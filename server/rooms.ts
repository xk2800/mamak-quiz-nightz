// Server-side game state. One Room per room code, held in memory.
// The server is the only source of truth: clients send intents, the room
// applies them and the caller broadcasts the new state.

import { boardOf, isLevel, isSet, parseKey, tileIn, type Category, type Level } from "../shared/questions";
import { createHash } from "node:crypto";
import type { CustomSet } from "../shared/custom";
import { ANSWER_SECS_DEFAULT, ANSWER_SECS_MAX, GAME_MINUTES_MAX, INTRO_SECONDS, MAX_PLAYERS, NAME_MAX, type Phase, type RoomState } from "../shared/protocol";

/** Timing knobs. Tests shrink these so a "minute" takes milliseconds. */
export interface Timing { introMs: number; minuteMs: number; secondMs?: number }
export const REAL_TIMING: Timing = { introMs: INTRO_SECONDS * 1000, minuteMs: 60_000, secondMs: 1000 };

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
  private introEndsAt = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** When the game clock runs out (while running), or how much is left (while paused). */
  private clockEndsAt = 0;
  private clockLeft = 0;
  private clockTotal = 0;
  paused = false;
  /** Called when the room changes on its own (the 3-2-1 ends, time runs out), so the caller can broadcast. */
  onChange: () => void = () => {};
  timing: Timing = REAL_TIMING;
  sound = { on: true, volume: 0.7 };
  /** What the last Right or Wrong changed, so the host can undo it. */
  private lastJudge: null | {
    playerId: string; correct: boolean; points: number; sips: number; timedOut: boolean;
    before: { current: NonNullable<Room["current"]>; used: Record<string, true>; penalty: Room["penalty"] };
    board: string;
  } = null;
  private undoneCount = 0;
  /** A set someone made, played instead of the built-in level and set. */
  /** The custom set being played, kept as it was when the host picked it, so an edit doesn't change a game under way. */
  custom: null | { code: string; name: string; board: Category[]; rev: string } = null;
  /** Goes up each time the host picks a board, so a slow load can tell it was overtaken. */
  selection = 0;
  /** Seconds a player gets to answer after buzzing. 0 means no limit. */
  answerSecs = ANSWER_SECS_DEFAULT;
  private turnTimer: ReturnType<typeof setTimeout> | undefined;
  private turnEndsAt = 0;
  private turnLeft = 0;
  private turnTotal = 0;
  /** Phones show the question text unless the host turns this off. */
  phoneQuestions = true;
  private soundTest = 0;
  /** Each open TV screen, by connection id, and whether it can play sound. */
  tvAudio = new Map<string, boolean>();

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
        ? { msLeft: Math.max(0, this.introEndsAt - Date.now()), seconds: Math.round(this.timing.introMs / 1000) }
        : null,
      clock: this.phase === "playing" || this.phase === "over"
        ? { msLeft: this.msLeft(), totalMs: this.clockTotal, paused: this.paused }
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
      current: this.current && { ...this.current, lockedOut: [...this.current.lockedOut], queue: [...this.current.queue] },
      hostConnected: this.hostSockets > 0,
      sound: {
        ...this.sound,
        tvs: this.tvAudio.size,
        tvReady: [...this.tvAudio.values()].filter(Boolean).length,
        test: this.soundTest,
      },
      lastJudge: this.lastJudge && {
        playerId: this.lastJudge.playerId, correct: this.lastJudge.correct,
        points: this.lastJudge.points, sips: this.lastJudge.sips, timedOut: this.lastJudge.timedOut,
      },
      custom: this.custom && { code: this.custom.code, name: this.custom.name, rev: this.custom.rev },
      answerSecs: this.answerSecs,
      turn: this.turnTotal > 0 && this.current?.buzzer
        ? {
            playerId: this.current.buzzer,
            msLeft: this.paused ? this.turnLeft : Math.max(0, this.turnEndsAt - Date.now()),
            totalMs: this.turnTotal,
            paused: this.paused,
          }
        : null,
      undone: this.undoneCount,
      phoneQuestions: this.phoneQuestions,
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
    if (this.lastJudge?.playerId === id) this.lastJudge = null;
    const c = this.current;
    if (c) {
      c.queue = c.queue.filter((x) => x !== id);
      c.lockedOut = c.lockedOut.filter((x) => x !== id);
      if (c.buzzer === id) this.nextInLine();
    }
  }

  /** Game time left, in milliseconds. */
  msLeft(): number {
    if (this.phase === "over") return 0;
    if (this.phase !== "playing") return 0;
    return this.paused ? this.clockLeft : Math.max(0, this.clockEndsAt - Date.now());
  }

  private schedule(ms: number, fn: () => void) {
    clearTimeout(this.timer);
    this.timer = setTimeout(fn, Math.max(0, ms));
  }

  private get secondMs() { return this.timing.secondMs ?? 1000; }

  /** Start the answering player's clock, if the host set an answer time. */
  private startTurn() {
    this.stopTurn();
    if (this.answerSecs <= 0 || !this.current?.buzzer || this.phase !== "playing") return;
    this.turnTotal = this.answerSecs * this.secondMs;
    if (this.paused) { this.turnLeft = this.turnTotal; return; }
    this.turnEndsAt = Date.now() + this.turnTotal;
    this.turnTimer = setTimeout(() => this.turnTimeout(), this.turnTotal);
  }

  private stopTurn() {
    clearTimeout(this.turnTimer);
    this.turnTimer = undefined;
    this.turnEndsAt = 0;
    this.turnLeft = 0;
    this.turnTotal = 0;
  }

  /** The answering player ran out of time: it counts as a wrong answer. */
  private turnTimeout() {
    if (this.paused || !this.current?.buzzer) return;
    if (this.judge(false, true)) this.onChange();
  }

  /**
   * After a wrong answer (or a removed player), the next person who buzzed in
   * gets their turn. With nobody waiting, buzzing opens for whoever hasn't tried.
   */
  private nextInLine() {
    const c = this.current;
    if (!c) return;
    c.buzzer = null;
    while (c.queue.length > 0) {
      const id = c.queue.shift()!;
      if (this.player(id) && !c.lockedOut.includes(id)) {
        c.buzzer = id;
        c.buzzOpen = false;
        this.startTurn();
        return;
      }
    }
    this.stopTurn();
    c.buzzOpen = !c.revealed && this.players.some((x) => !c.lockedOut.includes(x.id));
  }

  /** Host setting: seconds to answer after a buzz, 0 for no limit. */
  setAnswerTime(secs: unknown): boolean {
    if (typeof secs !== "number" || !Number.isFinite(secs)) return false;
    const s = Math.min(ANSWER_SECS_MAX, Math.max(0, Math.round(secs)));
    if (s === this.answerSecs) return false;
    this.answerSecs = s;
    if (s === 0) this.stopTurn();
    return true;
  }

  /** Give the answering player a few more seconds. */
  moreTime(secs: unknown): boolean {
    if (this.turnTotal <= 0 || !this.current?.buzzer || typeof secs !== "number" || !Number.isFinite(secs)) return false;
    const ms = Math.min(60, Math.max(1, Math.round(secs))) * this.secondMs;
    this.turnTotal += ms;
    if (this.paused) { this.turnLeft += ms; return true; }
    this.turnEndsAt += ms;
    clearTimeout(this.turnTimer);
    this.turnTimer = setTimeout(() => this.turnTimeout(), Math.max(0, this.turnEndsAt - Date.now()));
    return true;
  }

  /** Start from the lobby: a short 3-2-1, then a game clock of `minutes`. */
  start(minutes: unknown): boolean {
    if (this.phase !== "lobby" || typeof minutes !== "number" || !Number.isFinite(minutes)) return false;
    const m = Math.min(GAME_MINUTES_MAX, Math.max(1, Math.round(minutes)));
    this.clockTotal = m * this.timing.minuteMs;
    this.paused = false;
    const goLive = () => {
      this.phase = "playing";
      this.clockEndsAt = Date.now() + this.clockTotal;
      this.schedule(this.clockTotal, () => this.timeUp());
    };
    if (this.timing.introMs <= 0) { goLive(); return true; }
    this.phase = "countdown";
    this.introEndsAt = Date.now() + this.timing.introMs;
    this.schedule(this.timing.introMs, () => {
      if (this.phase !== "countdown") return;
      goLive();
      this.onChange();
    });
    return true;
  }

  private timeUp() {
    if (this.phase !== "playing" || this.paused) return;
    this.finish();
    this.onChange();
  }

  pause(): boolean {
    if (this.phase !== "playing" || this.paused) return false;
    this.clockLeft = Math.max(0, this.clockEndsAt - Date.now());
    this.paused = true;
    clearTimeout(this.timer);
    if (this.turnTotal > 0) {
      this.turnLeft = Math.max(0, this.turnEndsAt - Date.now());
      clearTimeout(this.turnTimer);
    }
    return true;
  }

  resume(): boolean {
    if (this.phase !== "playing" || !this.paused) return false;
    this.paused = false;
    this.clockEndsAt = Date.now() + this.clockLeft;
    this.schedule(this.clockLeft, () => this.timeUp());
    if (this.turnTotal > 0 && this.current?.buzzer) {
      this.turnEndsAt = Date.now() + this.turnLeft;
      this.turnTimer = setTimeout(() => this.turnTimeout(), this.turnLeft);
    }
    return true;
  }

  /** Add game time. After time's up, adding time carries the game on. */
  addTime(minutes: unknown): boolean {
    if (typeof minutes !== "number" || !Number.isFinite(minutes)) return false;
    const m = Math.min(60, Math.max(1, Math.round(minutes)));
    const ms = m * this.timing.minuteMs;
    if (this.phase === "over") {
      this.phase = "playing";
      this.paused = false;
      this.clockTotal += ms;
      this.clockEndsAt = Date.now() + ms;
      this.schedule(ms, () => this.timeUp());
      return true;
    }
    if (this.phase !== "playing") return false;
    this.clockTotal += ms;
    if (this.paused) this.clockLeft += ms;
    else {
      this.clockEndsAt += ms;
      this.schedule(this.clockEndsAt - Date.now(), () => this.timeUp());
    }
    return true;
  }

  /**
   * Time's up (or the host ends the game). An open question that was already
   * answered or revealed counts as played; one still waiting is put back, so
   * nobody wins or loses points on it.
   */
  finish(): boolean {
    if (this.phase !== "playing") return false;
    clearTimeout(this.timer);
    this.stopTurn();
    if (this.current?.revealed) this.used[this.current.k] = true;
    this.current = null;
    this.lastJudge = null;
    this.penalty = null;
    this.paused = false;
    this.phase = "over";
    return true;
  }

  /** Whether players' phones show the question text, or only its category and points. */
  setPhoneQuestions(on: unknown): boolean {
    if (typeof on !== "boolean" || on === this.phoneQuestions) return false;
    this.phoneQuestions = on;
    return true;
  }

  /** TV sound on or off, and its volume (0 to 1). */
  setSound(on: unknown, volume: unknown): boolean {
    let changed = false;
    if (typeof on === "boolean" && on !== this.sound.on) { this.sound.on = on; changed = true; }
    if (typeof volume === "number" && Number.isFinite(volume)) {
      const v = Math.round(Math.min(1, Math.max(0, volume)) * 100) / 100;
      if (v !== this.sound.volume) { this.sound.volume = v; changed = true; }
    }
    return changed;
  }

  /** Ask every TV to play a test chime. */
  testSound(): boolean {
    this.soundTest++;
    return true;
  }

  /** Back to the lobby: stops the clock and closes any open question. Scores stay. */
  toLobby(): boolean {
    if (this.phase === "lobby") return false;
    clearTimeout(this.timer);
    this.stopTurn();
    this.phase = "lobby";
    this.paused = false;
    this.lastJudge = null;
    this.current = null;
    this.penalty = null;
    return true;
  }

  open(k: unknown): boolean {
    if (this.phase !== "playing" || this.paused || !parseKey(k) || !this.tileAt(k)) return false;
    this.stopTurn();
    this.current = { k: k as string, revealed: false, buzzOpen: true, buzzer: null, lockedOut: [], rightBy: null, queue: [] };
    this.lastJudge = null;
    this.penalty = null;
    return true;
  }

  /**
   * First buzz wins and starts that player's answer clock. Anyone who buzzes
   * while someone is answering joins the line, in the order they buzzed.
   * Returns true if the room changed.
   */
  buzz(playerId: string): boolean {
    const c = this.current;
    if (!c || c.revealed || this.paused || this.phase !== "playing") return false;
    if (c.lockedOut.includes(playerId) || !this.player(playerId)) return false;
    if (!c.buzzer) {
      if (!c.buzzOpen) return false;
      c.buzzer = playerId;
      c.buzzOpen = false;
      this.startTurn();
      return true;
    }
    if (c.buzzer === playerId || c.queue.includes(playerId)) return false;
    c.queue.push(playerId);
    return true;
  }

  /** The board being played: a custom set if the host picked one, otherwise the built-in level and set. */
  board(): Category[] {
    return this.custom?.board ?? boardOf(this.level, this.set);
  }

  tileAt(k: unknown) {
    return tileIn(this.board(), k);
  }

  tile() {
    return this.current ? this.tileAt(this.current.k) : null;
  }

  /** Switch difficulty and/or question set. The board starts fresh; scores and sips stay. */
  setBoard(level: unknown, set: unknown = 1): boolean {
    if (!isLevel(level)) return false;
    const n = isSet(level, set) ? set : 1;
    this.selection++;
    if (level === this.level && n === this.set && !this.custom) return false;
    this.level = level;
    this.set = n;
    this.custom = null;
    this.lastJudge = null;
    this.used = {};
    this.stopTurn();
    this.current = null;
    this.penalty = null;
    return true;
  }

  /** Play a set someone made. Like switching set: a fresh board, and scores and sips stay. */
  setCustom(code: string, set: CustomSet): boolean {
    const rev = createHash("sha256").update(JSON.stringify(set)).digest("hex").slice(0, 12);
    if (this.custom?.code === code && this.custom.rev === rev) return false;
    this.custom = { code, name: set.name, board: set.categories, rev };
    this.lastJudge = null;
    this.stopTurn();
    this.used = {};
    this.current = null;
    this.penalty = null;
    return true;
  }

  /** Judge the player who buzzed. Right: points and reveal. Wrong: lose points, drink, others may buzz. */
  judge(correct: boolean, timedOut = false): boolean {
    const c = this.current, t = this.tile();
    if (!c || !t || !c.buzzer || c.rightBy || c.revealed) return false; // already judged
    const p = this.player(c.buzzer);
    if (!p) return false;
    this.lastJudge = {
      playerId: p.id, correct, points: t.points, sips: correct ? 0 : t.sips, timedOut,
      before: { current: { ...c, lockedOut: [...c.lockedOut], queue: [...c.queue] }, used: { ...this.used }, penalty: this.penalty },
      board: `${this.level}-${this.set}`,
    };
    if (correct) {
      p.score += t.points;
      c.revealed = true;
      c.rightBy = p.id;
      c.buzzOpen = false;
      c.queue = [];
      this.stopTurn();
    } else {
      p.score -= t.points;
      p.sips += t.sips;
      this.penalty = { id: ++this.penaltyCount, playerId: p.id, sips: t.sips, timedOut };
      c.lockedOut.push(p.id);
      this.nextInLine();
    }
    return true;
  }

  /** Take back the last Right or Wrong: points and sips go back, and the question returns to who buzzed. */
  undo(): boolean {
    const j = this.lastJudge;
    this.lastJudge = null;
    if (!j || j.board !== `${this.level}-${this.set}`) return false;
    const p = this.player(j.playerId);
    if (!p) return false;
    p.score += j.correct ? -j.points : j.points;
    p.sips = Math.max(0, p.sips - j.sips);
    const here = new Set(this.players.map((x) => x.id));
    this.current = {
      ...j.before.current,
      lockedOut: j.before.current.lockedOut.filter((id) => here.has(id)),
      queue: j.before.current.queue.filter((id) => here.has(id)),
    };
    this.used = { ...j.before.used };
    this.penalty = null;
    this.startTurn(); // the player gets a fresh answer clock
    this.undoneCount++;
    return true;
  }

  reveal() {
    if (!this.current) return false;
    this.current.revealed = true;
    this.current.buzzOpen = false;
    this.current.queue = [];
    this.stopTurn();
    return true;
  }

  reopenBuzz() {
    if (!this.current) return false;
    Object.assign(this.current, { buzzOpen: true, buzzer: null, lockedOut: [], queue: [] });
    this.stopTurn();
    return true;
  }

  close(markUsed: boolean) {
    if (!this.current) return false;
    this.stopTurn();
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
    clearTimeout(this.timer);
    this.stopTurn();
    this.phase = "lobby";
    this.paused = false;
    for (const p of this.players) { p.score = 0; p.sips = 0; }
    this.lastJudge = null;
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
  constructor(private timing: Timing = REAL_TIMING) {}

  create(level: Level = "medium", set = 1): Room {
    let code = "";
    do {
      code = Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
    } while (this.map.has(code));
    const room = new Room(code, level, set);
    room.timing = this.timing;
    this.map.set(code, room);
    return room;
  }

  get(code: unknown): Room | undefined {
    return typeof code === "string" ? this.map.get(code.toUpperCase()) : undefined;
  }

  /** Drop rooms nobody has touched for a while and that have no open connections. */
  sweep(now = Date.now()) {
    for (const [code, room] of this.map) {
      if (room.connections === 0 && now - room.lastActive > ROOM_IDLE_MS) { room.toLobby(); this.map.delete(code); }
    }
  }

  /** Every custom board being played right now. */
  customBoards(): Category[][] {
    return [...this.map.values()].flatMap((r) => (r.custom ? [r.custom.board] : []));
  }

  get size() {
    return this.map.size;
  }
}
