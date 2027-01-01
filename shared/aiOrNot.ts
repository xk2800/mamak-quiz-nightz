// Picture clues for the "AI or Not?" column.
//
// Pictures live in public/ai-or-not/ and are listed in public/ai-or-not/manifest.json.
// Each entry fills one tile: level, set (1 to 5), tier (1 to 5, for 200 to 1000 points),
// file, kind ("real" or "ai"), tell (the giveaway shown on the reveal) and credit
// (author and licence for a real photo, or the model for an AI one).
//
// A board's column switches to pictures only once all five of its tiers are listed,
// so a half-filled board never mixes pictures with the written clues.

import manifest from "../public/ai-or-not/manifest.json";
import type { Level, Question } from "./questions";

const isLevel = (x: unknown): x is Level => x === "easy" || x === "medium" || x === "hard";

export interface PictureClue {
  level: Level;
  set: number;
  tier: number;
  file: string;
  kind: "real" | "ai";
  tell: string;
  credit: string;
}

export const PICTURE_DIR = "/ai-or-not/";

export function validClue(x: unknown): x is PictureClue {
  const c = x as Partial<PictureClue>;
  return !!c && isLevel(c.level) && Number.isInteger(c.set) && Number.isInteger(c.tier)
    && (c.tier as number) >= 1 && (c.tier as number) <= 5
    && typeof c.file === "string" && /^[\w.-]+\.(jpe?g|png|webp)$/i.test(c.file)
    && (c.kind === "real" || c.kind === "ai")
    && typeof c.tell === "string" && c.tell.length > 0
    && typeof c.credit === "string" && c.credit.length > 0;
}

export const PICTURE_CLUES: PictureClue[] = (manifest as unknown[]).filter(validClue);

export function toQuestion(c: PictureClue): Question {
  return [
    "Real photo or AI-generated?",
    c.kind === "real" ? "Real photo" : "AI-generated",
    `${c.tell} ${c.credit}`,
    PICTURE_DIR + c.file,
  ];
}

/** The five picture questions for a board, or null if that board isn't fully covered yet. */
export function picturesFor(level: Level, set: number): Question[] | null {
  const tiers = [1, 2, 3, 4, 5].map((t) => PICTURE_CLUES.find((c) => c.level === level && c.set === set && c.tier === t));
  return tiers.every(Boolean) ? tiers.map((c) => toQuestion(c!)) : null;
}
