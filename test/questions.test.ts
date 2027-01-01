import { expect, test } from "bun:test";
import { CATEGORY_INFO, LEVELS, QUESTIONS, SET_COUNT } from "../shared/questions";

test("every level has 5 sets, each with the same eight categories and five questions per category", () => {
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
  expect(CATEGORY_INFO).toHaveLength(8);
  expect(all).toHaveLength(3 * SET_COUNT * CATEGORY_INFO.length * 5);
  const seen = new Set<string>(), dups: string[] = [];
  for (const q of all) { if (seen.has(q)) dups.push(q); seen.add(q); }
  expect(dups).toEqual([]);
});

test("AI or Not? answers are Real Malaysian or AI, with both in every set", () => {
  for (const l of LEVELS) {
    for (const board of QUESTIONS[l]) {
      const cat = board.find((c) => c.t === "AI or Not?");
      expect(cat).toBeDefined();
      const answers = cat!.q.map((q) => q[1]);
      for (const a of answers) expect(["Real Malaysian", "AI"]).toContain(a);
      expect(answers.filter((a) => a === "AI").length).toBeGreaterThanOrEqual(2);
      expect(answers.filter((a) => a === "Real Malaysian").length).toBeGreaterThanOrEqual(2);
    }
  }
});
