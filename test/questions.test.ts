import { expect, test } from "bun:test";
import { LEVELS, QUESTIONS } from "../shared/questions";

test("every level has the same six categories with five questions each", () => {
  const titles = QUESTIONS.medium.map((c) => c.t);
  for (const l of LEVELS) {
    expect(QUESTIONS[l].map((c) => c.t)).toEqual(titles);
    for (const c of QUESTIONS[l]) {
      expect(c.q).toHaveLength(5);
      for (const [q, a, note] of c.q) {
        expect(q.length).toBeGreaterThan(5);
        expect(a.length).toBeGreaterThan(0);
        expect(note.length).toBeGreaterThan(0);
      }
    }
  }
});

test("no question appears in two levels", () => {
  const all = LEVELS.flatMap((l) => QUESTIONS[l].flatMap((c) => c.q.map((q) => q[0])));
  expect(new Set(all).size).toBe(all.length);
  expect(all).toHaveLength(90);
});
