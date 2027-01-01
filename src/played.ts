import { SET_COUNT, type Level } from "../shared/questions";
import { store } from "./storage";

// Which question sets this browser has hosted, so the next game can start on a fresh one.
const KEY = "mq-played";

type Played = Partial<Record<Level, number[]>>;

function read(): Played {
  try {
    const v: unknown = JSON.parse(store.get(KEY) ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Played) : {};
  } catch { return {}; }
}

export function playedSets(level: Level): number[] {
  const list = read()[level];
  return Array.isArray(list) ? list.filter((n) => Number.isInteger(n)) : [];
}

export function markPlayed(level: Level, set: number) {
  const all = read();
  const list = new Set(playedSets(level));
  list.add(set);
  // Once every set has been played, start the cycle again with just this one.
  all[level] = list.size >= SET_COUNT ? [set] : [...list].sort((a, b) => a - b);
  store.set(KEY, JSON.stringify(all));
}

/** The first set of a level this browser hasn't hosted yet, or set 1 once all are done. */
export function nextUnplayed(level: Level): number {
  const done = playedSets(level);
  for (let n = 1; n <= SET_COUNT; n++) if (!done.includes(n)) return n;
  return 1;
}
