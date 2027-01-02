// Opens real WebSocket clients against the Bun server and plays through a question.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createServer } from "../server/index";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ClientMsg, RoomState, ServerMsg } from "../shared/protocol";

let app: ReturnType<typeof createServer>;
let url = "";
let http = "";
const dataDir = mkdtempSync(join(tmpdir(), "mq-sets-"));

beforeAll(() => {
  app = createServer({ port: 0, distDir: "/nonexistent", timing: { introMs: 0, minuteMs: 60_000 }, dataDir });
  url = `ws://localhost:${app.server.port}/ws`;
  http = `http://localhost:${app.server.port}`;
});
afterAll(() => { app.stop(); rmSync(dataDir, { recursive: true, force: true }); });

class Client {
  ws!: WebSocket;
  msgs: ServerMsg[] = [];
  state: RoomState | null = null;
  private waiters: { pred: (m: ServerMsg) => boolean; res: (m: ServerMsg) => void }[] = [];

  static async open(at = url) {
    const c = new Client();
    c.ws = new WebSocket(at);
    c.ws.onmessage = (e) => {
      const m: ServerMsg = JSON.parse(e.data as string);
      c.msgs.push(m);
      if (m.t === "state") c.state = m.state;
      c.waiters = c.waiters.filter((w) => (w.pred(m) ? (w.res(m), false) : true));
    };
    await new Promise((r) => (c.ws.onopen = r));
    return c;
  }
  send(m: ClientMsg) { this.ws.send(JSON.stringify(m)); }
  next<T extends ServerMsg["t"]>(t: T, pred: (m: Extract<ServerMsg, { t: T }>) => boolean = () => true) {
    return new Promise<Extract<ServerMsg, { t: T }>>((res, rej) => {
      const timer = setTimeout(() => rej(new Error(`timed out waiting for ${t}`)), 2000);
      this.waiters.push({ pred: (m) => m.t === t && pred(m as never), res: (m) => { clearTimeout(timer); res(m as never); } });
    });
  }
  until(pred: (s: RoomState) => boolean) {
    if (this.state && pred(this.state)) return Promise.resolve(this.state);
    return this.next("state", (m) => pred(m.state)).then((m) => m.state);
  }
  close() { this.ws.close(); }
}

async function setup(names: string[], level?: "easy" | "medium" | "hard", set?: number, opts: { lobby?: boolean; at?: string } = {}) {
  const host = await Client.open(opts.at);
  host.send({ t: "create", level, set });
  const { code, token } = await host.next("created");
  const players = [];
  for (const name of names) {
    const p = await Client.open(opts.at);
    p.send({ t: "join", code, role: "player", name });
    const j = await p.next("joined");
    players.push({ c: p, id: j.playerId!, token: j.token });
  }
  await host.until((s) => s.players.length === names.length);
  if (!opts.lobby) {
    host.send({ t: "start", minutes: 30 });
    await host.until((s) => s.phase === "playing");
  }
  return { host, code, token, players };
}

test("first buzz wins, and later buzzes join the line in the order they came", async () => {
  const { host, players } = await setup(["Aina", "Ben", "Chong"]);
  host.send({ t: "open", k: "0-2" });
  await host.until((s) => s.current?.k === "0-2");
  await Promise.all(players.map((p) => p.c.until((s) => !!s.current)));

  players[1].c.send({ t: "buzz" });
  await new Promise((r) => setTimeout(r, 20));
  players[0].c.send({ t: "buzz" });
  players[2].c.send({ t: "buzz" });
  const s = await host.until((s) => !!s.current?.buzzer);
  await new Promise((r) => setTimeout(r, 50));
  expect(host.state!.current!.buzzer).toBe(players[1].id);
  expect(s.current!.buzzOpen).toBe(false);
  expect(host.state!.current!.queue).toEqual([players[0].id, players[2].id]);
  players[1].c.send({ t: "buzz" }); // buzzing again while answering does nothing
  players[0].c.send({ t: "buzz" }); // nor does buzzing again while in line
  await new Promise((r) => setTimeout(r, 50));
  expect(host.state!.current!.queue).toEqual([players[0].id, players[2].id]);
  [host, ...players.map((p) => p.c)].forEach((c) => c.close());
});

test("simultaneous buzzes produce exactly one winner", async () => {
  const { host, players } = await setup(["P1", "P2", "P3", "P4", "P5", "P6"]);
  host.send({ t: "open", k: "3-4" });
  await Promise.all(players.map((p) => p.c.until((s) => !!s.current)));
  players.forEach((p) => p.c.send({ t: "buzz" }));
  await host.until((s) => !!s.current?.buzzer);
  await new Promise((r) => setTimeout(r, 80));
  const winner = host.state!.current!.buzzer;
  expect(players.map((p) => p.id)).toContain(winner!);
  for (const p of players) expect(p.c.state!.current!.buzzer).toBe(winner);
  [host, ...players.map((p) => p.c)].forEach((c) => c.close());
});

test("wrong answer costs points and sips, then another player can buzz and win", async () => {
  const { host, players } = await setup(["Aina", "Ben"]);
  const [a, b] = players;
  host.send({ t: "open", k: "4-3" }); // 800 points, 3 sips
  await a.c.until((s) => !!s.current);
  a.c.send({ t: "buzz" });
  await host.until((s) => s.current?.buzzer === a.id);
  host.send({ t: "judge", correct: false });
  let s = await host.until((s) => !!s.current?.lockedOut.includes(a.id));
  expect(s.players.find((p) => p.id === a.id)).toMatchObject({ score: -800, sips: 3 });
  expect(s.current).toMatchObject({ buzzer: null, buzzOpen: true });
  expect(s.penalty).toMatchObject({ playerId: a.id, sips: 3 });

  a.c.send({ t: "buzz" }); // locked out: ignored
  b.c.send({ t: "buzz" });
  s = await host.until((s) => !!s.current?.buzzer);
  expect(s.current!.buzzer).toBe(b.id);
  host.send({ t: "judge", correct: true });
  s = await host.until((s) => !!s.current?.revealed);
  expect(s.players.find((p) => p.id === b.id)).toMatchObject({ score: 800, sips: 0 });

  host.send({ t: "close", used: true });
  s = await host.until((s) => s.current === null);
  expect(s.used["4-3"]).toBe(true);
  expect(s.penalty).toBeNull();
  [host, a.c, b.c].forEach((c) => c.close());
});

test("a player who refreshes gets the same seat back", async () => {
  const { host, code, players } = await setup(["Aina"]);
  const [a] = players;
  host.send({ t: "score", playerId: a.id, delta: 300 });
  await host.until((s) => s.players[0].score === 300);
  a.c.close();
  await host.until((s) => s.players[0].connected === false);

  const again = await Client.open();
  again.send({ t: "join", code, role: "player", token: a.token });
  const j = await again.next("joined");
  expect(j.playerId).toBe(a.id);
  const s = await host.until((s) => s.players[0].connected);
  expect(s.players).toHaveLength(1);
  expect(s.players[0].score).toBe(300);
  [host, again].forEach((c) => c.close());
});

test("the host can rejoin with its token, and nobody else can host", async () => {
  const { host, code, token, players } = await setup(["Aina"]);
  host.close();
  const h2 = await Client.open();
  h2.send({ t: "join", code, role: "host", token });
  expect((await h2.next("joined")).role).toBe("host");

  const intruder = await Client.open();
  intruder.send({ t: "join", code, role: "host", token: "guess" });
  expect((await intruder.next("error")).code).toBe("bad_token");

  // players and the TV can't run host actions
  players[0].c.send({ t: "open", k: "0-0" });
  players[0].c.send({ t: "score", playerId: players[0].id, delta: 5000 });
  const tv = await Client.open();
  tv.send({ t: "join", code, role: "tv" });
  await tv.next("joined");
  tv.send({ t: "open", k: "0-0" });
  await new Promise((r) => setTimeout(r, 80));
  expect(h2.state!.current).toBeNull();
  expect(h2.state!.players[0].score).toBe(0);
  [h2, intruder, tv, players[0].c].forEach((c) => c.close());
});

test("joining a room that doesn't exist gives a clear error", async () => {
  const c = await Client.open();
  c.send({ t: "join", code: "ZZZZ", role: "player", name: "Ghost" });
  expect((await c.next("error")).code).toBe("no_room");
  c.close();
});

test("the host picks a level, and switching level gives a fresh board but keeps scores", async () => {
  const { host, players } = await setup(["Aina"], "hard");
  let s = await host.until((s) => s.level === "hard");
  expect(s.level).toBe("hard");

  host.send({ t: "open", k: "1-0" });
  await host.until((s) => !!s.current);
  host.send({ t: "close", used: true });
  host.send({ t: "score", playerId: players[0].id, delta: 400 });
  await host.until((s) => !!s.used["1-0"] && s.players[0].score === 400);

  players[0].c.send({ t: "level", level: "easy" }); // players can't change it
  host.send({ t: "level", level: "nonsense" as never }); // unknown levels are ignored
  await new Promise((r) => setTimeout(r, 60));
  expect(host.state!.level).toBe("hard");

  host.send({ t: "level", level: "easy" });
  s = await host.until((s) => s.level === "easy");
  expect(s.used).toEqual({});
  expect(s.players[0].score).toBe(400);
  [host, players[0].c].forEach((c) => c.close());
});

test("a room made without a level starts on Medium", async () => {
  const { host } = await setup([]);
  expect((await host.until(() => true)).level).toBe("medium");
  host.close();
});

test("the host picks a question set, and switching set gives a fresh board but keeps scores", async () => {
  const { host, players } = await setup(["Aina"], "easy", 3);
  let s = await host.until((s) => s.level === "easy");
  expect(s.set).toBe(3);

  host.send({ t: "open", k: "0-0" });
  await host.until((s) => !!s.current);
  host.send({ t: "close", used: true });
  host.send({ t: "score", playerId: players[0].id, delta: 200 });
  await host.until((s) => !!s.used["0-0"] && s.players[0].score === 200);

  host.send({ t: "level", level: "easy", set: 99 }); // out of range falls back to set 1
  s = await host.until((s) => s.set === 1);
  expect(s.used).toEqual({});
  expect(s.players[0].score).toBe(200);

  host.send({ t: "level", level: "hard", set: 5 });
  s = await host.until((s) => s.level === "hard" && s.set === 5);
  expect(s.players[0].score).toBe(200);
  [host, players[0].c].forEach((c) => c.close());
});

test("a room made without a set starts on set 1", async () => {
  const { host } = await setup([]);
  expect((await host.until(() => true)).set).toBe(1);
  host.close();
});

test("a new room waits in the lobby, and tiles can't open until the game starts", async () => {
  const { host, players } = await setup(["Aina"], undefined, undefined, { lobby: true });
  expect(host.state!.phase).toBe("lobby");
  expect(host.state!.clock).toBeNull();
  host.send({ t: "open", k: "0-0" });
  await new Promise((r) => setTimeout(r, 60));
  expect(host.state!.current).toBeNull();
  players[0].c.send({ t: "start", minutes: 30 }); // players can't start the game
  await new Promise((r) => setTimeout(r, 60));
  expect(host.state!.phase).toBe("lobby");
  [host, ...players.map((p) => p.c)].forEach((c) => c.close());
});

test("the host can undo a Wrong: points, sips and the buzz go back", async () => {
  const { host, players } = await setup(["Aina", "Ben"]);
  const [a, b] = players;
  host.send({ t: "open", k: "4-3" }); // 800 points, 3 sips
  await a.c.until((s) => !!s.current);
  a.c.send({ t: "buzz" });
  await host.until((s) => s.current?.buzzer === a.id);
  host.send({ t: "judge", correct: false });
  let s = await host.until((s) => !!s.lastJudge);
  expect(s.lastJudge).toEqual({ playerId: a.id, correct: false, points: 800, sips: 3, timedOut: false });
  b.c.send({ t: "undo" }); // players can't undo
  await new Promise((r) => setTimeout(r, 60));
  expect(host.state!.lastJudge).not.toBeNull();
  host.send({ t: "undo" });
  s = await host.until((s) => s.undone === 1);
  expect(s.players.find((p) => p.id === a.id)).toMatchObject({ score: 0, sips: 0 });
  expect(s.current).toMatchObject({ k: "4-3", buzzer: a.id, lockedOut: [], revealed: false });
  expect(s.penalty).toBeNull();
  expect(s.lastJudge).toBeNull();
  host.send({ t: "undo" }); // nothing left to undo
  await new Promise((r) => setTimeout(r, 60));
  expect(host.state!.undone).toBe(1);
  [host, a.c, b.c].forEach((c) => c.close());
});

test("an answer can only be judged once, and Undo keeps a tile that was already used", async () => {
  const { host, players } = await setup(["Aina", "Ben"]);
  const [a, b] = players;
  host.send({ t: "open", k: "0-0" }); // 200 points
  await a.c.until((s) => !!s.current);
  a.c.send({ t: "buzz" });
  await host.until((s) => s.current?.buzzer === a.id);
  host.send({ t: "judge", correct: true });
  host.send({ t: "judge", correct: true }); // a second R: ignored
  host.send({ t: "judge", correct: false }); // and a W after Right: ignored
  await host.until((s) => !!s.current?.rightBy);
  await new Promise((r) => setTimeout(r, 80));
  expect(host.state!.players.find((p) => p.id === a.id)!.score).toBe(200);
  host.send({ t: "close", used: true });
  // reopen the used tile, judge again, then undo: the tile stays used
  host.send({ t: "open", k: "0-0" });
  await b.c.until((s) => s.current?.k === "0-0" && s.current.buzzOpen);
  b.c.send({ t: "buzz" });
  await host.until((s) => s.current?.buzzer === b.id);
  host.send({ t: "judge", correct: false });
  await host.until((s) => !!s.lastJudge && !s.lastJudge.correct);
  host.send({ t: "undo" });
  const s = await host.until((s) => s.undone === 1);
  expect(s.used["0-0"]).toBe(true);
  [host, a.c, b.c].forEach((c) => c.close());
});

test("Undo leaves out players who were removed since", async () => {
  const { host, players } = await setup(["Aina", "Ben", "Chen"]);
  const [a, b] = players;
  host.send({ t: "open", k: "2-1" });
  await a.c.until((s) => !!s.current);
  a.c.send({ t: "buzz" });
  await host.until((s) => s.current?.buzzer === a.id);
  host.send({ t: "judge", correct: false });
  await host.until((s) => !!s.current?.lockedOut.includes(a.id));
  b.c.send({ t: "buzz" });
  await host.until((s) => s.current?.buzzer === b.id);
  host.send({ t: "judge", correct: false });
  await host.until((s) => !!s.current?.lockedOut.includes(b.id));
  host.send({ t: "removePlayer", playerId: a.id });
  await host.until((s) => !s.players.some((p) => p.id === a.id));
  host.send({ t: "undo" });
  const s = await host.until((s) => s.undone === 1);
  expect(s.current!.lockedOut).toEqual([]);
  expect(s.current!.buzzer).toBe(b.id);
  [host, ...players.map((p) => p.c)].forEach((c) => c.close());
});

test("the host can undo a Right even after going back to the board", async () => {
  const { host, players } = await setup(["Aina"]);
  const [a] = players;
  host.send({ t: "open", k: "1-0" }); // 200 points
  await a.c.until((s) => !!s.current);
  a.c.send({ t: "buzz" });
  await host.until((s) => s.current?.buzzer === a.id);
  host.send({ t: "judge", correct: true });
  await host.until((s) => !!s.current?.rightBy);
  host.send({ t: "close", used: true });
  let s = await host.until((s) => s.current === null && !!s.used["1-0"]);
  expect(s.players[0].score).toBe(200);
  host.send({ t: "undo" });
  s = await host.until((s) => s.undone === 1);
  expect(s.players[0].score).toBe(0);
  expect(s.used["1-0"]).toBeUndefined();
  expect(s.current).toMatchObject({ k: "1-0", buzzer: a.id, revealed: false, rightBy: null });
  // opening another tile means the old judgement can no longer be undone
  host.send({ t: "judge", correct: true });
  await host.until((s) => !!s.lastJudge);
  host.send({ t: "close", used: true });
  host.send({ t: "open", k: "1-1" });
  s = await host.until((s) => s.current?.k === "1-1");
  expect(s.lastJudge).toBeNull();
  [host, a.c].forEach((c) => c.close());
});

test("marking right records who got it; showing the answer doesn't", async () => {
  const { host, players } = await setup(["Aina", "Ben"]);
  host.send({ t: "open", k: "0-1" });
  await players[0].c.until((s) => !!s.current?.buzzOpen);
  players[0].c.send({ t: "buzz" });
  await host.until((s) => s.current?.buzzer === players[0].id);
  host.send({ t: "reveal" });
  const shown = await host.until((s) => !!s.current?.revealed);
  expect(shown.current!.rightBy).toBeNull();
  host.send({ t: "close", used: true });
  host.send({ t: "open", k: "0-2" });
  await players[1].c.until((s) => s.current?.k === "0-2" && s.current.buzzOpen);
  players[1].c.send({ t: "buzz" });
  await host.until((s) => s.current?.buzzer === players[1].id);
  host.send({ t: "judge", correct: true });
  const right = await host.until((s) => !!s.current?.rightBy);
  expect(right.current!.rightBy).toBe(players[1].id);
  [host, ...players.map((p) => p.c)].forEach((c) => c.close());
});

test("only the host can turn TV sound on or off and set its volume", async () => {
  const { host, players } = await setup(["Aina"]);
  expect(host.state!.sound).toEqual({ on: true, volume: 0.7, tvs: 0, tvReady: 0, test: 0 });
  players[0].c.send({ t: "sound", on: false });
  await new Promise((r) => setTimeout(r, 60));
  expect(host.state!.sound.on).toBe(true);
  host.send({ t: "sound", on: false, volume: 5 });
  const s = await host.until((s) => !s.sound.on);
  expect(s.sound.volume).toBe(1);
  [host, ...players.map((p) => p.c)].forEach((c) => c.close());
});

test("only the host can choose whether phones show the question", async () => {
  const { host, players } = await setup(["Aina"]);
  expect(host.state!.phoneQuestions).toBe(true);
  players[0].c.send({ t: "phoneQuestions", on: false });
  await new Promise((r) => setTimeout(r, 60));
  expect(host.state!.phoneQuestions).toBe(true);
  host.send({ t: "phoneQuestions", on: false });
  await players[0].c.until((s) => s.phoneQuestions === false);
  host.send({ t: "phoneQuestions", on: true });
  await players[0].c.until((s) => s.phoneQuestions === true);
  [host, ...players.map((p) => p.c)].forEach((c) => c.close());
});

test("the host sees whether each TV can play sound, and can send a test chime", async () => {
  const { host, code, players } = await setup(["Aina"]);
  const tv = await Client.open();
  tv.send({ t: "join", code, role: "tv" });
  await host.until((s) => s.sound.tvs === 1 && s.sound.tvReady === 0);
  players[0].c.send({ t: "tvAudio", ready: true }); // only a TV can report this
  await new Promise((r) => setTimeout(r, 60));
  expect(host.state!.sound.tvReady).toBe(0);
  tv.send({ t: "tvAudio", ready: true });
  await host.until((s) => s.sound.tvReady === 1);
  host.send({ t: "soundTest" });
  await tv.until((s) => s.sound.test === 1);
  tv.close();
  await host.until((s) => s.sound.tvs === 0 && s.sound.tvReady === 0);
  [host, ...players.map((p) => p.c)].forEach((c) => c.close());
});

// A second server where the 3-2-1 takes 300 ms and a "minute" of game time takes 400 ms.
describe("game clock", () => {
  let fast: ReturnType<typeof createServer>;
  let at = "";
  beforeAll(() => {
    fast = createServer({ port: 0, distDir: "/nonexistent", timing: { introMs: 300, minuteMs: 400 }, dataDir });
    at = `ws://localhost:${fast.server.port}/ws`;
  });
  afterAll(() => fast.stop());
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  test("start runs a 3-2-1, then the game clock, for everyone including late joiners", async () => {
    const { host, code, players } = await setup(["Aina"], undefined, undefined, { lobby: true, at });
    host.send({ t: "start", minutes: 5 });
    const s = await host.until((s) => s.phase === "countdown");
    expect(s.countdown!.msLeft).toBeLessThanOrEqual(300);
    const tv = await Client.open(at);
    tv.send({ t: "join", code, role: "tv" });
    await Promise.all([host, tv, players[0].c].map((c) => c.until((s) => s.phase === "playing")));
    expect(host.state!.clock!.totalMs).toBe(5 * 400);
    expect(host.state!.clock!.msLeft).toBeGreaterThan(1500);
    host.send({ t: "start", minutes: 9 }); // ignored once the game is on
    host.send({ t: "open", k: "0-0" });
    await host.until((s) => s.current?.k === "0-0");
    expect(host.state!.clock!.totalMs).toBe(2000);
    [host, tv, ...players.map((p) => p.c)].forEach((c) => c.close());
  });

  test("when time runs out the game is over: board locked, unanswered question put back", async () => {
    const { host, players } = await setup(["Aina", "Ben"], undefined, undefined, { lobby: true, at });
    host.send({ t: "start", minutes: 1 });
    await host.until((s) => s.phase === "playing");
    host.send({ t: "score", playerId: players[1].id, delta: 400 });
    host.send({ t: "open", k: "2-2" });
    await host.until((s) => s.current?.k === "2-2");
    const over = await host.until((s) => s.phase === "over");
    expect(over.current).toBeNull();
    expect(over.used["2-2"]).toBeUndefined();
    expect(over.clock!.msLeft).toBe(0);
    await players[0].c.until((s) => s.phase === "over");
    host.send({ t: "open", k: "0-0" });
    players[0].c.send({ t: "buzz" });
    await wait(60);
    expect(host.state!.current).toBeNull();
    // Adding time after the end carries the game on.
    host.send({ t: "addTime", minutes: 1 });
    const again = await host.until((s) => s.phase === "playing");
    expect(again.players.find((p) => p.id === players[1].id)!.score).toBe(400);
    [host, ...players.map((p) => p.c)].forEach((c) => c.close());
  });

  test("a revealed question still counts when time runs out, and the host can end early", async () => {
    const { host, players } = await setup(["Aina"], undefined, undefined, { lobby: true, at });
    host.send({ t: "start", minutes: 10 });
    await host.until((s) => s.phase === "playing");
    host.send({ t: "open", k: "1-1" });
    await host.until((s) => s.current?.k === "1-1");
    host.send({ t: "reveal" });
    await host.until((s) => !!s.current?.revealed);
    host.send({ t: "end" });
    const over = await host.until((s) => s.phase === "over");
    expect(over.used["1-1"]).toBe(true);
    [host, ...players.map((p) => p.c)].forEach((c) => c.close());
  });

  test("pausing freezes the clock and blocks tiles and buzzing; adding time extends it", async () => {
    const { host, players } = await setup(["Aina"], undefined, undefined, { lobby: true, at });
    host.send({ t: "start", minutes: 2 });
    await host.until((s) => s.phase === "playing");
    host.send({ t: "pause" });
    const p1 = await host.until((s) => !!s.clock?.paused);
    await wait(1000);
    host.send({ t: "addTime", minutes: 1 });
    const p2 = await host.until((s) => s.clock!.totalMs === 1200);
    expect(p2.phase).toBe("playing"); // didn't run out while paused
    expect(p2.clock!.msLeft).toBe(p1.clock!.msLeft + 400);
    host.send({ t: "open", k: "0-0" });
    await wait(60);
    expect(host.state!.current).toBeNull();
    host.send({ t: "resume" });
    await host.until((s) => !s.clock!.paused);
    await host.until((s) => s.phase === "over");
    [host, ...players.map((p) => p.c)].forEach((c) => c.close());
  });

  test("going back to the lobby stops the clock, and a new game returns to the lobby", async () => {
    const { host, players } = await setup(["Aina"], undefined, undefined, { lobby: true, at });
    host.send({ t: "start", minutes: 1 });
    await host.until((s) => s.phase === "playing");
    host.send({ t: "lobby" });
    await host.until((s) => s.phase === "lobby");
    await wait(700);
    expect(host.state!.phase).toBe("lobby"); // the old timer didn't fire
    host.send({ t: "start", minutes: 30 });
    await host.until((s) => s.phase === "playing");
    host.send({ t: "score", playerId: players[0].id, delta: 200 });
    await host.until((s) => s.players[0].score === 200);
    host.send({ t: "reset" });
    const s = await host.until((s) => s.phase === "lobby");
    expect(s.players[0].score).toBe(0);
    expect(s.clock).toBeNull();
    [host, ...players.map((p) => p.c)].forEach((c) => c.close());
  });
});

// A server where a "second" of answer time takes 20 ms.
describe("answer timer", () => {
  let fast: ReturnType<typeof createServer>;
  let at = "";
  beforeAll(() => {
    fast = createServer({ port: 0, distDir: "/nonexistent", timing: { introMs: 0, minuteMs: 60_000, secondMs: 20 }, dataDir });
    at = `ws://localhost:${fast.server.port}/ws`;
  });
  afterAll(() => fast.stop());
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  test("the host sets the answer time, and only the host can", async () => {
    const { host, players } = await setup(["Aina"], undefined, undefined, { at });
    expect(host.state!.answerSecs).toBe(10);
    players[0].c.send({ t: "answerTime", secs: 30 });
    await wait(60);
    expect(host.state!.answerSecs).toBe(10);
    host.send({ t: "answerTime", secs: 15 });
    await players[0].c.until((s) => s.answerSecs === 15);
    host.send({ t: "answerTime", secs: 999 });
    await host.until((s) => s.answerSecs === 60);
    [host, ...players.map((p) => p.c)].forEach((c) => c.close());
  });

  test("running out of time counts as wrong, and the next in line gets a fresh clock", async () => {
    const { host, players } = await setup(["Aina", "Ben"], undefined, undefined, { at });
    const [a, b] = players;
    host.send({ t: "answerTime", secs: 10 }); // 200 ms here
    host.send({ t: "open", k: "1-1" }); // 400 points, 2 sips
    await a.c.until((s) => !!s.current?.buzzOpen);
    a.c.send({ t: "buzz" });
    await host.until((s) => s.current?.buzzer === a.id);
    b.c.send({ t: "buzz" });
    let s = await host.until((s) => s.current?.queue.includes(b.id) ?? false);
    expect(s.turn).toMatchObject({ playerId: a.id, totalMs: 200 });
    s = await host.until((s) => s.penalty?.playerId === a.id);
    expect(s.penalty!.timedOut).toBe(true);
    expect(s.players.find((p) => p.id === a.id)).toMatchObject({ score: -400, sips: 2 });
    expect(s.current).toMatchObject({ buzzer: b.id, queue: [], lockedOut: [a.id] });
    expect(s.turn).toMatchObject({ playerId: b.id, totalMs: 200 });
    expect(s.lastJudge).toMatchObject({ playerId: a.id, timedOut: true });
    // Ben answers wrong before his time is up: nobody is left, so buzzing stays closed
    host.send({ t: "judge", correct: false });
    s = await host.until((s) => s.current?.buzzer === null);
    expect(s.current!.buzzOpen).toBe(false);
    expect(s.turn).toBeNull();
    [host, a.c, b.c].forEach((c) => c.close());
  });

  test("a wrong answer passes the turn to whoever buzzed next, in order", async () => {
    const { host, players } = await setup(["Aina", "Ben", "Chen"], undefined, undefined, { at });
    const [a, b, c] = players;
    host.send({ t: "answerTime", secs: 0 }); // no limit, so only the order matters
    host.send({ t: "open", k: "0-0" });
    await a.c.until((s) => !!s.current?.buzzOpen);
    c.c.send({ t: "buzz" });
    await host.until((s) => s.current?.buzzer === c.id);
    a.c.send({ t: "buzz" });
    await host.until((s) => s.current?.queue.length === 1);
    b.c.send({ t: "buzz" });
    let s = await host.until((s) => s.current?.queue.length === 2);
    expect(s.current!.queue).toEqual([a.id, b.id]);
    expect(s.turn).toBeNull();
    host.send({ t: "judge", correct: false });
    s = await host.until((s) => s.current?.buzzer === a.id);
    expect(s.current!.queue).toEqual([b.id]);
    host.send({ t: "judge", correct: true });
    s = await host.until((s) => !!s.current?.rightBy);
    expect(s.current!.queue).toEqual([]);
    [host, ...players.map((p) => p.c)].forEach((x) => x.close());
  });

  test("pausing freezes the answer clock, and the host can add seconds", async () => {
    const { host, players } = await setup(["Aina"], undefined, undefined, { at });
    const [a] = players;
    host.send({ t: "answerTime", secs: 5 }); // 100 ms here
    host.send({ t: "open", k: "0-1" });
    await a.c.until((s) => !!s.current?.buzzOpen);
    a.c.send({ t: "buzz" });
    await host.until((s) => s.current?.buzzer === a.id);
    host.send({ t: "pause" });
    await host.until((s) => !!s.turn?.paused);
    await wait(250);
    expect(host.state!.current!.buzzer).toBe(a.id); // still their turn
    host.send({ t: "moreTime", secs: 10 }); // +200 ms
    let s = await host.until((s) => (s.turn?.totalMs ?? 0) === 300);
    expect(s.turn!.msLeft).toBeGreaterThan(200);
    host.send({ t: "resume" });
    s = await host.until((s) => s.penalty?.playerId === a.id);
    expect(s.penalty!.timedOut).toBe(true);
    [host, a.c].forEach((c) => c.close());
  });

  test("undoing a time-out gives the player their turn back with a fresh clock", async () => {
    const { host, players } = await setup(["Aina", "Ben"], undefined, undefined, { at });
    const [a, b] = players;
    host.send({ t: "answerTime", secs: 5 }); // 100 ms here
    host.send({ t: "open", k: "0-2" });
    await a.c.until((s) => !!s.current?.buzzOpen);
    a.c.send({ t: "buzz" });
    await host.until((s) => s.current?.buzzer === a.id);
    b.c.send({ t: "buzz" });
    await host.until((s) => s.current?.queue.length === 1);
    host.send({ t: "pause" }); // keep Ben's turn from running out too
    await host.until((s) => !!s.clock?.paused);
    host.send({ t: "resume" });
    let s = await host.until((s) => s.penalty?.playerId === a.id);
    host.send({ t: "pause" });
    await host.until((s) => !!s.clock?.paused);
    host.send({ t: "undo" });
    s = await host.until((s) => s.undone === 1);
    expect(s.current).toMatchObject({ buzzer: a.id, queue: [b.id], lockedOut: [] });
    expect(s.turn).toMatchObject({ playerId: a.id, msLeft: 100, paused: true });
    expect(s.players.find((p) => p.id === a.id)).toMatchObject({ score: 0, sips: 0 });
    [host, a.c, b.c].forEach((c) => c.close());
  });

  test("showing the answer or going back to the board stops the clock", async () => {
    const { host, players } = await setup(["Aina"], undefined, undefined, { at });
    const [a] = players;
    host.send({ t: "answerTime", secs: 5 });
    host.send({ t: "open", k: "0-3" });
    await a.c.until((s) => !!s.current?.buzzOpen);
    a.c.send({ t: "buzz" });
    await host.until((s) => !!s.turn);
    host.send({ t: "reveal" });
    const s = await host.until((s) => !!s.current?.revealed);
    expect(s.turn).toBeNull();
    await wait(200);
    expect(host.state!.penalty).toBeNull(); // no late time-out
    expect(host.state!.players[0].score).toBe(0);
    [host, a.c].forEach((c) => c.close());
  });
});

describe("custom question sets", () => {
  const mk = (name: string, cats = 2) => ({
    name,
    categories: Array.from({ length: cats }, (_, ci) => ({
      t: `Cat ${ci + 1}`, s: "",
      q: [0, 1, 2, 3, 4].map((r) => [`Question ${ci}-${r}`, `Answer ${ci}-${r}`, ""]),
    })),
  });
  const post = (path: string, body: unknown) =>
    fetch(`${http}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

  test("saving gives a code and an edit key; only the edit key updates the set", async () => {
    let r = await post("/api/sets", { set: mk("Office Party") });
    expect(r.status).toBe(200);
    const { code, editKey } = await r.json();
    expect(code).toMatch(/^[A-HJ-NP-Z]{6}$/);
    expect(typeof editKey).toBe("string");
    r = await fetch(`${http}/api/sets/${code}`);
    const got = await r.json();
    expect(got.set.name).toBe("Office Party");
    expect(got.editKey).toBeUndefined();
    // the right key updates it in place
    r = await post("/api/sets", { set: mk("Office Party 2"), code, editKey });
    expect((await r.json()).code).toBe(code);
    expect((await (await fetch(`${http}/api/sets/${code}`)).json()).set.name).toBe("Office Party 2");
    // a wrong key makes a new copy instead
    r = await post("/api/sets", { set: mk("Hijack"), code, editKey: "nope" });
    const copy = await r.json();
    expect(copy.code).not.toBe(code);
    expect((await (await fetch(`${http}/api/sets/${code}`)).json()).set.name).toBe("Office Party 2");
  });

  test("a set with problems is refused with a list of what to fix", async () => {
    const bad = mk("");
    bad.categories[0].q[2][1] = "";
    const r = await post("/api/sets", { set: bad });
    expect(r.status).toBe(400);
    const { problems } = await r.json();
    expect(problems).toContain("Give the set a name.");
    expect(problems).toContain("Cat 1, 600 points: the answer is empty.");
    expect((await fetch(`${http}/api/sets/ZZZZZZ`)).status).toBe(404);
  });

  test("pictures upload as real images only, and are served back", async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    let r = await fetch(`${http}/api/images`, { method: "POST", body: png });
    expect(r.status).toBe(200);
    const { url: pic } = await r.json();
    expect(pic).toMatch(/^\/custom-img\/[a-z0-9]+\.png$/);
    r = await fetch(`${http}${pic}`);
    expect(r.headers.get("content-type")).toBe("image/png");
    expect(new Uint8Array(await r.arrayBuffer())).toEqual(png);
    r = await fetch(`${http}/api/images`, { method: "POST", body: "<svg onload=alert(1)>" });
    expect(r.status).toBe(400);
  });

  test("the host plays a custom set; its board replaces the built-in one and scores stay", async () => {
    const saved = await (await post("/api/sets", { set: mk("Tiny Set", 2) })).json();
    const { host, players } = await setup(["Aina"]);
    host.send({ t: "score", playerId: players[0].id, delta: 300 });
    players[0].c.send({ t: "useSet", code: saved.code }); // players can't
    await new Promise((r) => setTimeout(r, 80));
    expect(host.state!.custom).toBeNull();
    host.send({ t: "useSet", code: "zzzzzz" });
    const err = await host.next("error");
    expect(err.code).toBe("no_set");
    host.send({ t: "useSet", code: saved.code.toLowerCase() });
    let s = await host.until((s) => s.custom?.code === saved.code);
    expect(s.custom!.name).toBe("Tiny Set");
    expect(s.players[0].score).toBe(300);
    host.send({ t: "open", k: "5-0" }); // the set only has 2 categories
    host.send({ t: "open", k: "1-4" });
    s = await host.until((s) => s.current?.k === "1-4");
    players[0].c.send({ t: "buzz" });
    await host.until((s) => !!s.current?.buzzer);
    host.send({ t: "judge", correct: true });
    s = await host.until((s) => !!s.current?.rightBy);
    expect(s.players[0].score).toBe(1300);
    host.send({ t: "level", level: "medium", set: 1 }); // back to the built-in set
    s = await host.until((s) => s.custom === null);
    expect(s.current).toBeNull();
    [host, ...players.map((p) => p.c)].forEach((c) => c.close());
  });

  test("screens load the board the room picked, even after the set is edited", async () => {
    const first = await (await post("/api/sets", { set: mk("Versioned", 2) })).json();
    const { host, players } = await setup(["Aina"]);
    host.send({ t: "useSet", code: first.code });
    let s = await host.until((s) => s.custom?.code === first.code);
    const rev1 = s.custom!.rev;
    let b = await (await fetch(`${http}/api/rooms/${s.code}/board`)).json();
    expect(b.rev).toBe(rev1);
    expect(b.categories).toHaveLength(2);
    // the author edits the set down to one column; the game under way keeps its board
    await post("/api/sets", { set: mk("Versioned", 1), code: first.code, editKey: first.editKey });
    b = await (await fetch(`${http}/api/rooms/${s.code}/board`)).json();
    expect(b.rev).toBe(rev1);
    expect(b.categories).toHaveLength(2);
    // picking it again brings in the edit, with a new revision for every screen
    host.send({ t: "useSet", code: first.code });
    s = await host.until((s) => !!s.custom && s.custom.rev !== rev1);
    b = await (await fetch(`${http}/api/rooms/${s.code}/board`)).json();
    expect(b.rev).toBe(s.custom!.rev);
    expect(b.categories).toHaveLength(1);
    [host, ...players.map((p) => p.c)].forEach((c) => c.close());
  });

  test("a slow set load doesn't override a board the host picked after it", async () => {
    const saved = await (await post("/api/sets", { set: mk("Too Late", 2) })).json();
    const { host, players } = await setup(["Aina"]);
    host.send({ t: "useSet", code: saved.code });
    host.send({ t: "level", level: "hard", set: 2 });
    const s = await host.until((s) => s.level === "hard" && s.set === 2);
    await new Promise((r) => setTimeout(r, 150));
    expect(host.state!.custom).toBeNull();
    expect(s.custom).toBeNull();
    [host, ...players.map((p) => p.c)].forEach((c) => c.close());
  });

  test("an upload over the limit is refused without being kept, even with no length given up front", async () => {
    const chunk = new Uint8Array(256 * 1024);
    chunk.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    let sent = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(c) { if (sent >= 12) { c.close(); return; } sent++; c.enqueue(chunk); }, // 3 MB in all
    });
    const r = await fetch(`${http}/api/images`, { method: "POST", body, duplex: "half" } as RequestInit);
    expect(r.status).toBe(413);
    // a set over 300 KB of UTF-8 is refused, though it's fewer characters than that
    const big = mk("Big", 1);
    big.categories[0].s = "语".repeat(110_000);
    const r2 = await post("/api/sets", { set: big });
    expect(r2.status).toBe(413);
  });

  test("the maker can delete a set; its pictures go unless another set uses them", async () => {
    const pic = async (n: number) => {
      const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, n, n, n, n]);
      return (await (await fetch(`${http}/api/images`, { method: "POST", body: png })).json()).url as string;
    };
    const own = await pic(41), shared = await pic(42);
    const a = mk("Goner", 1);
    a.categories[0].q[0][3] = own;
    a.categories[0].q[1][3] = shared;
    const b = mk("Keeper", 1);
    b.categories[0].q[0][3] = shared;
    const sa = await (await post("/api/sets", { set: a })).json();
    await post("/api/sets", { set: b });
    const del = (code: string, editKey?: string) =>
      fetch(`${http}/api/sets/${code}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ editKey }) });
    expect((await del(sa.code, "nope")).status).toBe(403);
    expect((await del(sa.code)).status).toBe(403);
    expect((await fetch(`${http}/api/sets/${sa.code}`)).status).toBe(200);
    expect((await del(sa.code, sa.editKey)).status).toBe(200);
    expect((await fetch(`${http}/api/sets/${sa.code}`)).status).toBe(404);
    expect((await fetch(`${http}${own}`)).status).toBe(404);
    expect((await fetch(`${http}${shared}`)).status).toBe(200); // Keeper still uses it
    expect((await del(sa.code, sa.editKey)).status).toBe(404);
  });

  test("a game playing a set keeps its board and pictures after the set is deleted", async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 7, 7, 7, 7]);
    const url = (await (await fetch(`${http}/api/images`, { method: "POST", body: png })).json()).url as string;
    const set = mk("Live One", 1);
    set.categories[0].q[0][3] = url;
    const saved = await (await post("/api/sets", { set })).json();
    const { host, players } = await setup(["Aina"]);
    host.send({ t: "useSet", code: saved.code });
    const s = await host.until((s) => s.custom?.code === saved.code);
    const r = await fetch(`${http}/api/sets/${saved.code}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ editKey: saved.editKey }) });
    expect(r.status).toBe(200);
    expect((await fetch(`${http}/api/rooms/${s.code}/board`)).status).toBe(200);
    expect((await fetch(`${http}${url}`)).status).toBe(200);
    [host, ...players.map((p) => p.c)].forEach((c) => c.close());
  });
});

describe("behind a trusted proxy", () => {
  test("the save limit counts each visitor apart, using the proxy's forwarded address", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mq-proxy-"));
    const a = createServer({ port: 0, distDir: "/nonexistent", timing: { introMs: 0, minuteMs: 60_000 }, dataDir: dir, trustProxy: 1 });
    const base = `http://localhost:${a.server.port}`;
    const save = (xff: string) => fetch(`${base}/api/sets`, { method: "POST", headers: { "X-Forwarded-For": xff }, body: "{}" });
    try {
      // The proxy adds the address it saw at the end; anything before that came from the visitor.
      for (let i = 0; i < 60; i++) expect((await save("1.1.1.1")).status).toBe(400);
      expect((await save("1.1.1.1")).status).toBe(429);
      // a visitor can't dodge the limit by sending a made-up address of their own first
      expect((await save("6.6.6.6, 1.1.1.1")).status).toBe(429);
      expect((await save("2.2.2.2")).status).toBe(400);
    } finally {
      a.stop();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
