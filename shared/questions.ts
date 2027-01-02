// Question sets: 5 per difficulty level, 35 questions each, same seven categories, tiers and sips.
// Each set lives in its own file under shared/sets/ so it's easy to add more.
// Answers were checked in December 2026 and January 2027.
// Ringgit Rollercoaster prices are approximate and dated; the fake headlines are made up.

import easy1 from "./sets/easy-1";
import easy2 from "./sets/easy-2";
import easy3 from "./sets/easy-3";
import easy4 from "./sets/easy-4";
import easy5 from "./sets/easy-5";
import medium1 from "./sets/medium-1";
import medium2 from "./sets/medium-2";
import medium3 from "./sets/medium-3";
import medium4 from "./sets/medium-4";
import medium5 from "./sets/medium-5";
import hard1 from "./sets/hard-1";
import hard2 from "./sets/hard-2";
import hard3 from "./sets/hard-3";
import hard4 from "./sets/hard-4";
import hard5 from "./sets/hard-5";
import { picturesFor } from "./aiOrNot";

export type Question = [question: string, answer: string, note: string, picture?: string];
export interface Category { t: string; s: string; q: Question[] }

export const LEVELS = ["easy", "medium", "hard"] as const;
export type Level = (typeof LEVELS)[number];
export const LEVEL_NAMES: Record<Level, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };
export const isLevel = (x: unknown): x is Level => typeof x === "string" && (LEVELS as readonly string[]).includes(x);

export const POINTS = [200, 400, 600, 800, 1000] as const;
export const SIPS = [1, 2, 2, 3, 3] as const;

/** Category names and subtitles, shared by every set. */
export const CATEGORY_INFO: { t: string; s: string }[] = [
 {
  "t": "Teh Tarik Theory",
  "s": "Mamak knowledge, boss. No kurang manis answers."
 },
 {
  "t": "Scam or Legit?",
  "s": "Real headline or WhatsApp uncle forward? Say scam or legit."
 },
 {
  "t": "Jalan Sesak",
  "s": "Geography for people stuck in jam on the Federal Highway."
 },
 {
  "t": "Ringgit Rollercoaster",
  "s": "Year 2000 prices. Cue the ‘last time ah…’ stories. Closest guess wins."
 },
 {
  "t": "Git Push --Force",
  "s": "For the devs. Everyone else, just minum."
 },
 {
  "t": "Kena Bagi Chop",
  "s": "Adulting. Bring your IC and 3 photocopies."
 },
 {
  "t": "Malaysia Boleh!",
  "s": "General knowledge, boss. Dust off your Sejarah notes."
 },
 {
  "t": "AI or Not?",
  "s": "A real Malaysian typed it, or a chatbot trying too hard lah?"
 }
];

const RAW: Record<Level, Question[][][]> = {
  easy: [easy1, easy2, easy3, easy4, easy5],
  medium: [medium1, medium2, medium3, medium4, medium5],
  hard: [hard1, hard2, hard3, hard4, hard5],
};

/** QUESTIONS[level][setIndex] is a full board of seven categories. */
export const QUESTIONS: Record<Level, Category[][]> = Object.fromEntries(
  LEVELS.map((l) => [l, RAW[l].map((set, si) => CATEGORY_INFO.map((c, ci) => ({
    ...c,
    // The AI or Not? column uses pictures once a board has all five listed in the manifest.
    q: (c.t === "AI or Not?" && picturesFor(l, si + 1)) || set[ci],
  })))]),
) as Record<Level, Category[][]>;

export const SET_COUNT = 5;
export const isSet = (level: Level, n: unknown): n is number =>
  typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= QUESTIONS[level].length;

/** The board for a level and set (sets are numbered from 1). */
export function boardOf(level: Level, set: number): Category[] {
  return QUESTIONS[level][set - 1] ?? QUESTIONS[level][0];
}

export function parseKey(k: unknown): { ci: number; r: number } | null {
  if (typeof k !== "string" || !/^\d-\d$/.test(k)) return null;
  const [ci, r] = k.split("-").map(Number);
  if (POINTS[r] === undefined) return null;
  return { ci, r };
}

/** The question behind a tile on any board, built-in or custom. */
export function tileIn(board: Category[] | null | undefined, k: unknown) {
  const key = parseKey(k);
  const cat = key && board ? board[key.ci] : undefined;
  if (!key || !cat || !cat.q[key.r]) return null;
  return { ...key, cat, q: cat.q[key.r], points: POINTS[key.r], sips: SIPS[key.r] };
}

/** The question behind a tile for a built-in level and set. */
export function tileOf(level: Level, set: number, k: unknown) {
  return tileIn(boardOf(level, set), k);
}
