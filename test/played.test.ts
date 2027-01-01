import { beforeEach, expect, test } from "bun:test";

// A tiny in-memory localStorage for the browser-side helper.
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
  key: () => null,
  length: 0,
} as Storage;

const { markPlayed, nextUnplayed, playedSets } = await import("../src/played");

beforeEach(() => mem.clear());

test("the next game starts on the first set you haven't hosted", () => {
  expect(nextUnplayed("medium")).toBe(1);
  markPlayed("medium", 1);
  markPlayed("medium", 2);
  expect(nextUnplayed("medium")).toBe(3);
  expect(nextUnplayed("easy")).toBe(1); // levels are tracked separately
});

test("after all five sets, the cycle starts again", () => {
  for (const n of [1, 2, 3, 4]) markPlayed("hard", n);
  expect(nextUnplayed("hard")).toBe(5);
  markPlayed("hard", 5);
  expect(playedSets("hard")).toEqual([5]);
  expect(nextUnplayed("hard")).toBe(1);
});

test("bad stored history is ignored instead of crashing", () => {
  for (const bad of ["null", "true", "[]", "7", "\"x\""]) {
    localStorage.setItem("mq-played", bad);
    expect(playedSets("medium")).toEqual([]);
    expect(nextUnplayed("medium")).toBe(1);
    markPlayed("medium", 2);
    expect(playedSets("medium")).toEqual([2]);
  }
});
