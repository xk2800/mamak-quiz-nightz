// Server-side game state. One Room per room code, held in memory.
// The server is the only source of truth: clients send intents, the room
// applies them and the caller broadcasts the new state.

import { isLevel, isSet, parseKey, tileOf, type Level } from "../shared/questions";
import { COUNTDOWN_MAX, MAX_PLAYERS, NAME_MAX, type Phase, type RoomState } from "../shared/protocol";

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // no I or O
const ROOM_IDLE_MS = 6 * 60 * 60 * 1000;

interface Player {
  id: string;
  token: string;
  name: string;
  score: number;
  sips: number;
  sockets: number;
  manual: boolean;
}

export class Room {
  readonly code: string;
  readonly hostToken = crypto.randomUUID();
  players: Player[] = [];
  used: Record<string, true> = {};
  current: RoomState["current"] = null;
  hostSockets = 0;
  penalty: RoomState["penalty"] = null;
  private penaltyCount = 0;
  lastActive = Date.now();
  level: Level;
  set: number;
  phase: Phase = "lobby";
  private countdownEndsAt = 0;
  private countdownSeconds = 0;
  private countdownTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(code: string, level: Level = "medium", set = 1) {
    this.code = code;
    this.level = level;
    this.set = isSet(level, set) ? set : 1;
  }

  touch() {
    this.lastActive = Date.now();
  }

  get connections() {
    return this.hostSockets + this.players.reduce((n, p) => n + p.sockets, 0);
  }

  state(): RoomState {
    return {
      code: this.code,
      phase: this.phase,
      countdown: this.phase === "countdown"
        ? { msLeft: Math.max(0, this.countdownEndsAt - Date.now()), seconds: this.countdownSeconds }
        : null,
      level: this.level,
      set: this.set,
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        score: p.score,
        sips: p.sips,
        connected: p.sockets > 0,
        manual: p.manual,
      })),
      used: this.used,
      current: this.current && { ...this.current, lockedOut: [...this.current.lockedOut] },
      hostConnected: this.hostSockets > 0,
      penalty: this.penalty,
    };
  }

  player(id: string) {
    return this.players.find((p) => p.id === id);
  }

  playerByToken(token: string | undefined) {
    return token ? this.players.find((p) => p.token === token && !p.manual) : undefined;
  }

  /** Adds a seat. Returns an error code instead when the name or room is not OK. */
  addPlayer(rawName: unknown, manual: boolean): Player | "bad_name" | "room_full" {
    const name = cleanName(rawName);
    if (!name) return "bad_name";
    if (this.players.length >= MAX_PLAYERS) return "room_full";
    const p: Player = { id: crypto.randomUUID().slice(0, 8), token: crypto.randomUUID(), name: uniqueName(name, this.players), score: 0, sips: 0, sockets: 0, manual };
    this.players.push(p);
    return p;
  }

  removePlayer(id: string) {
    this.players = this.players.filter((p) => p.id !== id);
    if (this.current) {
      if (this.current.buzzer === id) {
        this.current.buzzer = null;
        this.current.buzzOpen = !this.current.revealed;
      }
      this.current.lockedOut = this.current.lockedOut.filter((x) => x !== id);
    }
  }

  /**
   * Start the game from the lobby after a countdown of `seconds` (0 starts at once).
   * `onLive` runs when the countdown ends, so the caller can broadcast the new phase.
   */
  start(seconds: unknown, onLive: () => void): boolean {
    if (this.phase !== "lobby" || typeof seconds !== "number" || !Number.isFinite(seconds)) return false;
    const s = Math.min(COUNTDOWN_MAX, Math.max(0, Math.round(seconds)));
    clearTimeout(this.countdownTimer);
    if (s === 0) { this.phase = "playing"; return true; }
    this.phase = "countdown";
    this.countdownSeconds = s;
    this.countdownEndsAt = Date.now() + s * 1000;
    this.countdownTimer = setTimeout(() => {
      if (this.phase !== "countdown") return;
      this.phase = "playing";
      onLive();
    }, s * 1000);
    return true;
  }

  /** Back to the lobby: stops a running countdown and closes any open question. Scores stay. */
  toLobby(): boolean {
    if (this.phase === "lobby") return false;
    clearTimeout(this.countdownTimer);
    this.phase = "lobby";
    this.current = null;
    this.penalty = null;
    return true;
  }

  open(k: unknown): boolean {
    if (this.phase !== "playing" || !parseKey(k)) return false;
    this.current = { k: k as string, revealed: false, buzzOpen: true, buzzer: null, lockedOut: [] };
    this.penalty = null;
    return true;
  }

  /** First buzz wins. Returns true if this buzz took the question. */
  buzz(playerId: string): boolean {
    const c = this.current;
    if (!c || !c.buzzOpen || c.buzzer || c.revealed) return false;
    if (c.lockedOut.includes(playerId) || !this.player(playerId)) return false;
    c.buzzer = playerId;
    c.buzzOpen = false;
    return true;
  }

  tile() {
    return this.current ? tileOf(this.level, this.set, this.current.k) : null;
  }

  /** Switch difficulty and/or question set. The board starts fresh; scores and sips stay. */
  setBoard(level: unknown, set: unknown = 1): boolean {
    if (!isLevel(level)) return false;
    const n = isSet(level, set) ? set : 1;
    if (level === this.level && n === this.set) return false;
    this.level = level;
    this.set = n;
    this.used = {};
    this.current = null;
    this.penalty = null;
    return true;
  }

  /** Judge the player who buzzed. Right: points and reveal. Wrong: lose points, drink, others may buzz. */
  judge(correct: boolean): boolean {
    const c = this.current, t = this.tile();
    if (!c || !t || !c.buzzer) return false;
    const p = this.player(c.buzzer);
    if (!p) return false;
    if (correct) {
      p.score += t.points;
      c.revealed = true;
      c.buzzOpen = false;
    } else {
      p.score -= t.points;
      p.sips += t.sips;
      this.penalty = { id: ++this.penaltyCount, playerId: p.id, sips: t.sips };
      c.lockedOut.push(p.id);
      c.buzzer = null;
      c.buzzOpen = this.players.some((x) => !c.lockedOut.includes(x.id));
    }
    return true;
  }

  reveal() {
    if (!this.current) return false;
    this.current.revealed = true;
    this.current.buzzOpen = false;
    return true;
  }

  reopenBuzz() {
    if (!this.current) return false;
    Object.assign(this.current, { buzzOpen: true, buzzer: null, lockedOut: [] });
    return true;
  }

  close(markUsed: boolean) {
    if (!this.current) return false;
    this.penalty = null;
    if (markUsed) this.used[this.current.k] = true;
    else delete this.used[this.current.k];
    this.current = null;
    return true;
  }

  adjust(id: string, field: "score" | "sips", delta: unknown) {
    const p = this.player(id);
    if (!p || typeof delta !== "number" || !Number.isFinite(delta) || Math.abs(delta) > 10000) return false;
    p[field] = field === "sips" ? Math.max(0, p.sips + Math.trunc(delta)) : p.score + Math.trunc(delta);
    return true;
  }

  /** New game: scores, sips and the board start over, and everyone goes back to the lobby. */
  reset() {
    clearTimeout(this.countdownTimer);
    this.phase = "lobby";
    for (const p of this.players) { p.score = 0; p.sips = 0; }
    this.used = {};
    this.current = null;
    this.penalty = null;
  }
}

function cleanName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, NAME_MAX);
}

function uniqueName(name: string, players: Player[]) {
  let n = name, i = 2;
  while (players.some((p) => p.name.toLowerCase() === n.toLowerCase())) n = `${name.slice(0, NAME_MAX - 3)} ${i++}`;
  return n;
}

export class Rooms {
  private map = new Map<string, Room>();

  create(level: Level = "medium", set = 1): Room {
    let code = "";
    do {
      code = Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
    } while (this.map.has(code));
    const room = new Room(code, level, set);
    this.map.set(code, room);
    return room;
  }

  get(code: unknown): Room | undefined {
    return typeof code === "string" ? this.map.get(code.toUpperCase()) : undefined;
  }

  /** Drop rooms nobody has touched for a while and that have no open connections. */
  sweep(now = Date.now()) {
    for (const [code, room] of this.map) {
      if (room.connections === 0 && now - room.lastActive > ROOM_IDLE_MS) this.map.delete(code);
    }
  }

  get size() {
    return this.map.size;
  }
}
