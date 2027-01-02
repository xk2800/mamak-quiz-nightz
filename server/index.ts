// Bun server: serves the built React app and runs the live rooms over WebSockets.
// Every room has one pub/sub topic; each change publishes the full room state.

import { join, normalize } from "node:path";
import type { ServerWebSocket } from "bun";
import { REAL_TIMING, Rooms, type Room, type Timing } from "./rooms";
import { isLevel } from "../shared/questions";
import { isSetCode } from "../shared/custom";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_SET_BYTES, SetStore, uploadedPictures } from "./setStore";
import type { ClientMsg, Role, ServerMsg } from "../shared/protocol";

interface SocketData {
  room?: string;
  role?: Role;
  playerId?: string;
  /** For TV screens: an id to track whether that screen can play sound. */
  tvId?: string;
}

type WS = ServerWebSocket<SocketData>;

export function createServer({
  port = 3000,
  distDir = join(import.meta.dir, "..", "dist"),
  timing = REAL_TIMING as Timing,
  dataDir = process.env.DATA_DIR || join(import.meta.dir, "..", "data"),
  // How many proxies (like Dokploy's Traefik) stand in front of the server. Only then
  // is X-Forwarded-For used to tell visitors apart; otherwise anyone could fake it.
  trustProxy = Math.max(0, Math.floor(Number(process.env.TRUST_PROXY) || 0)),
} = {}) {
  const rooms = new Rooms(timing);
  const store = new SetStore(dataDir);
  // A light limit on saves and uploads, per address: 60 every 10 minutes.
  const writes = new Map<string, { n: number; since: number }>();
  const tooMany = (ip: string) => {
    const now = Date.now();
    const w = writes.get(ip);
    if (!w || now - w.since > 10 * 60_000) { writes.set(ip, { n: 1, since: now }); return false; }
    return ++w.n > 60;
  };
  const sweeper = setInterval(() => { rooms.sweep(); writes.clear(); }, 10 * 60 * 1000);

  /** The visitor's address: the socket's, or the one the trusted proxy saw. */
  const clientIp = (req: Request, socketIp: string) => {
    if (!trustProxy) return socketIp;
    const hops = (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    // Each trusted proxy adds the address it got the request from, at the end.
    return hops[hops.length - trustProxy] ?? socketIp;
  };

  /**
   * Read a request body, keeping at most max bytes. Null if it's bigger. Past the
   * limit the rest is read and thrown away rather than kept, so memory stays
   * bounded (the server caps every body at 4 MB) and the connection stays usable.
   */
  async function readLimited(req: Request, max: number): Promise<Uint8Array | null> {
    if (!req.body) return new Uint8Array();
    let over = Number(req.headers.get("content-length") || 0) > max;
    const reader = req.body.getReader();
    const parts: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (over) continue;
      size += value.byteLength;
      if (size > max) { over = true; parts.length = 0; continue; }
      parts.push(value);
    }
    if (over) return null;
    const out = new Uint8Array(size);
    let at = 0;
    for (const p of parts) { out.set(p, at); at += p.byteLength; }
    return out;
  }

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
      case "useSet": {
        const code = typeof msg.code === "string" ? msg.code.trim().toUpperCase() : "";
        if (!isSetCode(code)) { send(ws, { t: "error", code: "no_set", message: "Set codes are 6 letters." }); break; }
        const pick = ++room.selection;
        store.get(code).then((set) => {
          if (room.selection !== pick) return; // the host picked something else while this loaded
          if (!set) return send(ws, { t: "error", code: "no_set", message: `There's no question set with the code ${code}.` });
          if (room.setCustom(code, set)) broadcast(room);
        }).catch(() => send(ws, { t: "error", code: "no_set", message: "That set couldn't be loaded just now." }));
        break;
      }
    }
    if (changed) broadcast(room);
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

  async function api(req: Request, path: string, ip: string): Promise<Response> {
    // The board a room is playing, exactly as the host picked it, so every screen shows the same questions.
    const rb = path.match(/^\/api\/rooms\/([A-Za-z]{4})\/board$/);
    if (rb && req.method === "GET") {
      const custom = rooms.get(rb[1].toUpperCase())?.custom;
      return custom ? json({ rev: custom.rev, name: custom.name, categories: custom.board }) : json({ message: "That room isn't playing its own set." }, 404);
    }
    const m = path.match(/^\/api\/sets\/([A-Za-z]{6})$/);
    if (m && req.method === "DELETE") {
      if (tooMany(ip)) return json({ message: "Too many changes from here. Try again in a few minutes." }, 429);
      const bytes = await readLimited(req, 4096);
      let body: { editKey?: unknown } = {};
      try { body = JSON.parse(new TextDecoder().decode(bytes ?? new Uint8Array())); } catch { /* no key */ }
      const keep = rooms.customBoards().flatMap(uploadedPictures);
      const r = await store.delete(m[1].toUpperCase(), body?.editKey, keep);
      if (r === "deleted") return json({ deleted: true });
      if (r === "wrong_key") return json({ message: "Only the browser that made this set can delete it." }, 403);
      return json({ message: "That set is already gone." }, 404);
    }
    if (m && req.method === "GET") {
      const code = m[1].toUpperCase();
      const set = await store.get(code);
      return set ? json({ code, set }) : json({ message: `There's no question set with the code ${code}.` }, 404);
    }
    if (path === "/api/sets" && req.method === "POST") {
      if (tooMany(ip)) return json({ message: "Too many saves from here. Try again in a few minutes." }, 429);
      const bytes = await readLimited(req, MAX_SET_BYTES);
      if (!bytes) return json({ problems: ["The set is too big to save."] }, 413);
      const text = new TextDecoder().decode(bytes);
      let body: { set?: unknown; code?: unknown; editKey?: unknown };
      try { body = JSON.parse(text); } catch { return json({ problems: ["That wasn't a question set."] }, 400); }
      const saved = await store.save(body?.set, body?.code, body?.editKey);
      return saved.ok ? json(saved) : json({ problems: saved.problems }, 400);
    }
    if (path === "/api/images" && req.method === "POST") {
      if (tooMany(ip)) return json({ message: "Too many uploads from here. Try again in a few minutes." }, 429);
      const bytes = await readLimited(req, MAX_IMAGE_BYTES);
      if (!bytes) return json({ message: "Pictures can be up to 2 MB." }, 413);
      const saved = await store.saveImage(bytes);
      return saved.ok ? json(saved) : json({ message: saved.message }, 400);
    }
    return json({ message: "Not found." }, 404);
  }

  const server = Bun.serve<SocketData>({
    port,
    maxRequestBodySize: 4 * 1024 * 1024, // a ceiling for every request; the routes set their own lower limits

    async fetch(req, srv) {
      const url = new URL(req.url);
      if (url.pathname === "/ws") {
        return srv.upgrade(req, { data: {} }) ? undefined : new Response("Expected a WebSocket", { status: 400 });
      }
      if (url.pathname === "/healthz") return new Response("ok");
      if (url.pathname.startsWith("/api/")) {
        return api(req, url.pathname, clientIp(req, srv.requestIP(req)?.address ?? "?")).catch(() => json({ message: "Something went wrong on the server." }, 500));
      }
      const img = url.pathname.match(/^\/custom-img\/([a-z0-9]{16,40})\.(png|jpg|webp|gif)$/);
      if (img) {
        const file = Bun.file(join(store.imgDir, `${img[1]}.${img[2]}`));
        if (!(await file.exists())) return new Response("Not found", { status: 404 });
        return new Response(file, { headers: {
          "Content-Type": IMAGE_TYPES[img[2]], "Cache-Control": "public, max-age=31536000, immutable",
          "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'",
        } });
      }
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
