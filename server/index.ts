// Bun server: serves the built React app and runs the live rooms over WebSockets.
// Every room has one pub/sub topic; each change publishes the full room state.

import { join, normalize } from "node:path";
import type { ServerWebSocket } from "bun";
import { REAL_TIMING, Rooms, type Room, type Timing } from "./rooms";
import { isLevel } from "../shared/questions";
import type { ClientMsg, Role, ServerMsg } from "../shared/protocol";

interface SocketData {
  room?: string;
  role?: Role;
  playerId?: string;
  /** For TV screens: an id to track whether that screen can play sound. */
  tvId?: string;
}

type WS = ServerWebSocket<SocketData>;

export function createServer({ port = 3000, distDir = join(import.meta.dir, "..", "dist"), timing = REAL_TIMING as Timing } = {}) {
  const rooms = new Rooms(timing);
  const sweeper = setInterval(() => rooms.sweep(), 10 * 60 * 1000);

  const send = (ws: WS, msg: ServerMsg): void => { ws.send(JSON.stringify(msg)); };
  const topic = (code: string) => `room:${code}`;
  const broadcast = (room: Room) => {
    room.touch();
    server.publish(topic(room.code), JSON.stringify({ t: "state", state: room.state() } satisfies ServerMsg));
  };

  function attach(ws: WS, room: Room, role: Role, playerId?: string) {
    detach(ws);
    ws.data = { room: room.code, role, playerId };
    if (role === "host") room.hostSockets++;
    if (role === "tv") { ws.data.tvId = crypto.randomUUID(); room.tvAudio.set(ws.data.tvId, false); }
    if (role === "player" && playerId) { const p = room.player(playerId); if (p) p.sockets++; }
    ws.subscribe(topic(room.code));
  }

  function detach(ws: WS) {
    const { room: code, role, playerId, tvId } = ws.data;
    const room = rooms.get(code);
    if (!room) return;
    if (role === "host") room.hostSockets = Math.max(0, room.hostSockets - 1);
    if (tvId) room.tvAudio.delete(tvId);
    if (role === "player" && playerId) { const p = room.player(playerId); if (p) p.sockets = Math.max(0, p.sockets - 1); }
    ws.unsubscribe(topic(room.code));
    ws.data = {};
    broadcast(room);
  }

  function handle(ws: WS, msg: ClientMsg) {
    if (msg.t === "create") {
      const level = isLevel(msg.level) ? msg.level : "medium";
      const room = rooms.create(level, typeof msg.set === "number" ? msg.set : 1);
      room.onChange = () => broadcast(room);
      attach(ws, room, "host");
      send(ws, { t: "created", code: room.code, token: room.hostToken });
      return broadcast(room);
    }

    if (msg.t === "join") {
      const room = rooms.get(msg.code);
      if (!room) return send(ws, { t: "error", code: "no_room", message: "That room doesn't exist. Check the code, or ask the host for a new one." });
      if (msg.role === "host") {
        if (msg.token !== room.hostToken) return send(ws, { t: "error", code: "bad_token", message: "Only the person who made this room can host it." });
        attach(ws, room, "host");
        send(ws, { t: "joined", role: "host", code: room.code, token: room.hostToken });
      } else if (msg.role === "tv") {
        attach(ws, room, "tv");
        send(ws, { t: "joined", role: "tv", code: room.code, token: "" });
      } else if (msg.role === "player") {
        let p = room.playerByToken(msg.token);
        if (!p) {
          const added = room.addPlayer(msg.name, false);
          if (added === "bad_name") return send(ws, { t: "error", code: "bad_name", message: "Type a name first." });
          if (added === "room_full") return send(ws, { t: "error", code: "room_full", message: "This room is full." });
          p = added;
        }
        attach(ws, room, "player", p.id);
        send(ws, { t: "joined", role: "player", code: room.code, token: p.token, playerId: p.id });
      } else return send(ws, { t: "error", code: "bad_msg", message: "Unknown role." });
      return broadcast(room);
    }

    const room = rooms.get(ws.data.room);
    if (!room) return;

    if (msg.t === "tvAudio") {
      const id = ws.data.tvId;
      if (ws.data.role === "tv" && id && room.tvAudio.get(id) !== (msg.ready === true)) {
        room.tvAudio.set(id, msg.ready === true);
        broadcast(room);
      }
      return;
    }

    if (msg.t === "buzz") {
      if (ws.data.role === "player" && ws.data.playerId && room.buzz(ws.data.playerId)) broadcast(room);
      return;
    }

    if (ws.data.role !== "host") return;
    let changed = false;
    switch (msg.t) {
      case "open": changed = room.open(msg.k); break;
      case "reveal": changed = room.reveal(); break;
      case "judge": changed = room.judge(msg.correct === true); break;
      case "reopenBuzz": changed = room.reopenBuzz(); break;
      case "close": changed = room.close(msg.used !== false); break;
      case "score": changed = room.adjust(msg.playerId, "score", msg.delta); break;
      case "sips": changed = room.adjust(msg.playerId, "sips", msg.delta); break;
      case "addPlayer": {
        const added = room.addPlayer(msg.name, true);
        if (typeof added === "string") send(ws, { t: "error", code: added, message: added === "room_full" ? "This room is full." : "Type a name first." });
        else changed = true;
        break;
      }
      case "removePlayer": room.removePlayer(msg.playerId); changed = true; break;
      case "level": changed = room.setBoard(msg.level, msg.set ?? 1); break;
      case "reset": room.reset(); changed = true; break;
      case "start": changed = room.start(msg.minutes); break;
      case "pause": changed = room.pause(); break;
      case "resume": changed = room.resume(); break;
      case "addTime": changed = room.addTime(msg.minutes); break;
      case "end": changed = room.finish(); break;
      case "sound": changed = room.setSound(msg.on, msg.volume); break;
      case "phoneQuestions": changed = room.setPhoneQuestions(msg.on); break;
      case "undo": changed = room.undo(); break;
      case "answerTime": changed = room.setAnswerTime(msg.secs); break;
      case "moreTime": changed = room.moreTime(msg.secs); break;
      case "soundTest": changed = room.testSound(); break;
      case "lobby": changed = room.toLobby(); break;
    }
    if (changed) broadcast(room);
  }

  const server = Bun.serve<SocketData>({
    port,
    async fetch(req, srv) {
      const url = new URL(req.url);
      if (url.pathname === "/ws") {
        return srv.upgrade(req, { data: {} }) ? undefined : new Response("Expected a WebSocket", { status: 400 });
      }
      if (url.pathname === "/healthz") return new Response("ok");
      return serveStatic(distDir, url.pathname);
    },
    websocket: {
      maxPayloadLength: 4 * 1024,
      idleTimeout: 120,
      message(ws, raw) {
        let msg: ClientMsg;
        try {
          msg = JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw));
        } catch {
          send(ws, { t: "error", code: "bad_msg", message: "Bad message." });
          return;
        }
        if (!msg || typeof msg !== "object" || typeof msg.t !== "string") return;
        handle(ws, msg);
      },
      close(ws) {
        detach(ws);
      },
    },
  });

  return { server, rooms, stop: () => { clearInterval(sweeper); server.stop(true); } };
}

async function serveStatic(distDir: string, pathname: string) {
  const rel = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, "");
  const path = join(distDir, rel);
  if (path.startsWith(distDir) && !rel.endsWith("/")) {
    const file = Bun.file(path);
    if (await file.exists()) {
      const cache = rel.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "no-cache";
      return new Response(file, { headers: { "Cache-Control": cache } });
    }
  }
  // Single-page app: /host/ABCD, /tv/ABCD and /play/ABCD all load index.html.
  const index = Bun.file(join(distDir, "index.html"));
  if (await index.exists()) return new Response(index, { headers: { "Cache-Control": "no-cache" } });
  return new Response("Build the client first with: bun run build", { status: 503 });
}

if (import.meta.main) {
  const port = Number(process.env.PORT) || 3000;
  createServer({ port });
  console.log(`Mamak Quiz Night is running on http://localhost:${port}`);
}
