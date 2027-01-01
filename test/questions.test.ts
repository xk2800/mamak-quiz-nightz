import { expect, test } from "bun:test";
import { CATEGORY_INFO, LEVELS, QUESTIONS, SET_COUNT } from "../shared/questions";

test("every level has 5 sets, each with the same seven categories and five questions per category", () => {
  const titles = CATEGORY_INFO.map((c) => c.t);
  for (const l of LEVELS) {
    expect(QUESTIONS[l]).toHaveLength(SET_COUNT);
    for (const board of QUESTIONS[l]) {
      expect(board.map((c) => c.t)).toEqual(titles);
      for (const c of board) {
        expect(c.q).toHaveLength(5);
        for (const [q, a, note] of c.q) {
          expect(q.length).toBeGreaterThan(5);
          expect(a.length).toBeGreaterThan(0);
          expect(note.length).toBeGreaterThan(0);
        }
      }
    }
  }
});

test("no question appears twice across any set or level", () => {
  const all = LEVELS.flatMap((l) => QUESTIONS[l].flatMap((board) => board.flatMap((c) => c.q.map((q) => q[0].trim().toLowerCase()))));
  expect(CATEGORY_INFO).toHaveLength(7);
  expect(all).toHaveLength(3 * SET_COUNT * CATEGORY_INFO.length * 5);
  const seen = new Set<string>(), dups: string[] = [];
  for (const q of all) { if (seen.has(q)) dups.push(q); seen.add(q); }
  expect(dups).toEqual([]);
});
