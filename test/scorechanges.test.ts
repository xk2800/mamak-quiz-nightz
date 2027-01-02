import { expect, test } from "bun:test";
import type { RoomState } from "../shared/protocol";
import { formatDelta, scoreChanges } from "../src/scoreChanges";

const player = (id: string, name: string, score: number) => ({ id, name, score, sips: 0, connected: true, manual: false });
const base = (players: ReturnType<typeof player>[], used: Record<string, true> = {}): RoomState => ({
  code: "ABCD", phase: "playing", countdown: null, clock: null, level: "medium", set: 1, players, used, current: null,
  hostConnected: true, lastJudge: null, undone: 0, answerSecs: 10, turn: null, custom: null, phoneQuestions: true, penalty: null, sound: { on: true, volume: 0.7, tvs: 0, tvReady: 0, test: 0 },
} as RoomState);

test("points going up or down each make a pop-up", () => {
  const a = base([player("1", "Aina", 0), player("2", "Ben", 400)], { "0-0": true });
  const b = base([player("1", "Aina", 600), player("2", "Ben", 200)], { "0-0": true, "0-1": true });
  expect(scoreChanges(a, b)).toEqual([
    { playerId: "1", name: "Aina", delta: 600 },
    { playerId: "2", name: "Ben", delta: -200 },
  ]);
});

test("nothing pops up on the first state, for new players or for a new game", () => {
  const a = base([player("1", "Aina", 600)], { "0-0": true });
  expect(scoreChanges(null, a)).toEqual([]);
  expect(scoreChanges(a, base([player("1", "Aina", 600), player("2", "Ben", 0)], { "0-0": true }))).toEqual([]);
  expect(scoreChanges(a, base([player("1", "Aina", 0)]))).toEqual([]);
});

test("the change is written with a plus or a real minus sign", () => {
  expect(formatDelta(400)).toBe("+400");
  expect(formatDelta(-200)).toBe("\u2212200");
});
