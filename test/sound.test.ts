import { expect, test } from "bun:test";
import { soundEvents } from "../src/soundEvents";
import type { RoomState } from "../shared/protocol";

const base: RoomState = {
  code: "ABCD", phase: "playing", countdown: null, clock: { msLeft: 60_000, totalMs: 60_000, paused: false },
  level: "medium", set: 1,
  players: [
    { id: "a", name: "Aina", score: 0, sips: 0, connected: true, manual: false },
    { id: "b", name: "Ben", score: 0, sips: 0, connected: true, manual: false },
  ],
  used: {}, current: { k: "0-0", revealed: false, buzzOpen: true, buzzer: null, lockedOut: [] },
  hostConnected: true, penalty: null, sound: { on: true, volume: 0.7 },
};
const next = (patch: Partial<RoomState>): RoomState => ({ ...base, ...patch });

test("a buzz plays that player's buzz sound", () => {
  const s = next({ current: { ...base.current!, buzzOpen: false, buzzer: "b" } });
  expect(soundEvents(base, s)).toEqual([{ kind: "buzz", player: 1 }]);
  expect(soundEvents(s, s)).toEqual([]); // nothing repeats on an unrelated update
});

test("right and wrong answers each get their own sound", () => {
  const buzzed = next({ current: { ...base.current!, buzzOpen: false, buzzer: "a" } });
  const right = next({ current: { ...buzzed.current!, revealed: true } });
  expect(soundEvents(buzzed, right)).toEqual([{ kind: "right" }]);
  const wrong = next({ penalty: { id: 1, playerId: "a", sips: 1 }, current: { ...base.current!, lockedOut: ["a"] } });
  expect(soundEvents(buzzed, wrong)).toEqual([{ kind: "wrong" }]);
  // The host showing the answer with nobody buzzed isn't a "right".
  expect(soundEvents(base, next({ current: { ...base.current!, revealed: true, buzzOpen: false } }))).toEqual([]);
});

test("the game starting and time running out have sounds, and a first state plays nothing", () => {
  expect(soundEvents(next({ phase: "countdown", current: null }), next({ current: null }))).toEqual([{ kind: "start" }]);
  expect(soundEvents(base, next({ phase: "over", current: null }))).toEqual([{ kind: "timeUp" }]);
  expect(soundEvents(null, base)).toEqual([]);
});
