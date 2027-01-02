import { expect, test } from "bun:test";
import { PATTERNS, vibesFor } from "../src/vibeEvents";
import { tickSupported } from "../src/vibrate";
import type { RoomState } from "../shared/protocol";

const base: RoomState = {
  code: "ABCD", phase: "playing", countdown: null, clock: { msLeft: 60_000, totalMs: 60_000, paused: false },
  level: "medium", set: 1,
  players: [
    { id: "a", name: "Aina", score: 0, sips: 0, connected: true, manual: false },
    { id: "b", name: "Ben", score: 0, sips: 0, connected: true, manual: false },
  ],
  used: {}, current: { k: "0-0", revealed: false, buzzOpen: true, buzzer: null, lockedOut: [], rightBy: null, queue: [] },
  hostConnected: true, penalty: null, lastJudge: null, undone: 0, answerSecs: 10, turn: null, custom: null, phoneQuestions: true, sound: { on: true, volume: 0.7, tvs: 0, tvReady: 0, test: 0 },
};
const next = (patch: Partial<RoomState>): RoomState => ({ ...base, ...patch });
const buzzedBy = (id: string) => next({ current: { ...base.current!, buzzOpen: false, buzzer: id } });

test("winning the buzz and losing it feel different, and only someone who tapped feels the loss", () => {
  expect(vibesFor(base, buzzedBy("a"), "a")).toEqual(["won"]);
  expect(vibesFor(base, buzzedBy("b"), "a", 1000, 1500)).toEqual(["beaten"]);
  expect(vibesFor(base, buzzedBy("b"), "a", 0, 10_000)).toEqual([]);
});

test("right and wrong answers vibrate only the player who answered", () => {
  const right = next({ current: { ...buzzedBy("a").current!, revealed: true, rightBy: "a" } });
  expect(vibesFor(buzzedBy("a"), next({ current: { ...buzzedBy("a").current!, revealed: true } }), "a")).toEqual([]);
  expect(vibesFor(buzzedBy("a"), right, "a")).toEqual(["right"]);
  expect(vibesFor(buzzedBy("a"), right, "b")).toEqual([]);
  const wrong = next({ penalty: { id: 3, playerId: "a", sips: 2, timedOut: false } });
  expect(vibesFor(buzzedBy("a"), wrong, "a")).toEqual(["wrong"]);
  expect(vibesFor(buzzedBy("a"), wrong, "b")).toEqual([]);
});

test("time's up vibrates everyone, and the patterns are all distinct", () => {
  expect(vibesFor(base, next({ phase: "over", current: null }), "b")).toEqual(["timeUp"]);
  const keys = Object.values(PATTERNS).map((p) => p.join(","));
  expect(new Set(keys).size).toBe(keys.length);
});

test("the iPhone buzz tick is used only where there's no vibration but there is a native switch", () => {
  expect(tickSupported({ hasVibrate: false, hasSwitch: true, touch: true })).toBe(true); // iPhone Safari
  expect(tickSupported({ hasVibrate: true, hasSwitch: false, touch: true })).toBe(false); // Android: real vibration instead
  expect(tickSupported({ hasVibrate: false, hasSwitch: true, touch: false })).toBe(false); // Safari on a Mac
  expect(tickSupported({ hasVibrate: false, hasSwitch: false, touch: true })).toBe(false); // older iPhones
});
