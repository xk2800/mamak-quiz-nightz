import { expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import manifest from "../public/ai-or-not/manifest.json";
import { PICTURE_CLUES, picturesFor, toQuestion, validClue } from "../shared/aiOrNot";
import { LEVELS, QUESTIONS, SET_COUNT } from "../shared/questions";

const dir = join(import.meta.dir, "..", "public", "ai-or-not");

test("every manifest entry is valid, has its picture, and fills a different tile", () => {
  const raw = manifest as unknown[];
  expect(raw.filter((x) => !validClue(x))).toEqual([]);
  const slots = new Set<string>();
  for (const c of PICTURE_CLUES) {
    expect(existsSync(join(dir, c.file))).toBe(true);
    const slot = `${c.level}-${c.set}-${c.tier}`;
    expect(slots.has(slot)).toBe(false);
    slots.add(slot);
  }
});

test("a fully covered board shows pictures with both kinds; others keep the written clues", () => {
  for (const l of LEVELS) {
    for (let s = 1; s <= SET_COUNT; s++) {
      const col = QUESTIONS[l][s - 1].find((c) => c.t === "AI or Not?")!;
      const pics = picturesFor(l, s);
      if (pics) {
        expect(col.q).toEqual(pics);
        expect(pics.filter((q) => q[1] === "AI-generated").length).toBeGreaterThanOrEqual(2);
        expect(pics.filter((q) => q[1] === "Real photo").length).toBeGreaterThanOrEqual(2);
      } else {
        expect(col.q.every((q) => q[3] === undefined)).toBe(true);
      }
    }
  }
});

test("a picture clue becomes a question with the credit on the reveal", () => {
  const q = toQuestion({ level: "easy", set: 1, tier: 1, file: "x.jpg", kind: "real", tell: "Readable shop signs.", credit: "Photo: A. Person, CC BY-SA 4.0, via Wikimedia Commons." });
  expect(q).toEqual(["Real photo or AI-generated?", "Real photo", "Readable shop signs. Photo: A. Person, CC BY-SA 4.0, via Wikimedia Commons.", "/ai-or-not/x.jpg"]);
  expect(validClue({ level: "easy", set: 1, tier: 6, file: "x.jpg", kind: "ai", tell: "t", credit: "c" })).toBe(false);
  expect(validClue({ level: "easy", set: 1, tier: 1, file: "../x.jpg", kind: "ai", tell: "t", credit: "c" })).toBe(false);
});
