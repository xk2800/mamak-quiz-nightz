import type { RoomState } from "../shared/protocol";

export type ScoreChange = { playerId: string; name: string; delta: number };

/**
 * Which players' points went up or down from one room state to the next,
 * for the pop-ups on the host laptop and the TV. A new game, which sets
 * everyone back to zero at once, shows nothing, and neither do players
 * who just joined or were removed.
 */
export function scoreChanges(prev: RoomState | null, next: RoomState): ScoreChange[] {
  if (!prev || prev.code !== next.code) return [];
  const wasUsed = Object.keys(prev.used).length > 0;
  const isNewGame = wasUsed && Object.keys(next.used).length === 0 && next.players.every((p) => p.score === 0);
  if (isNewGame) return [];
  const out: ScoreChange[] = [];
  for (const p of next.players) {
    const before = prev.players.find((q) => q.id === p.id);
    if (before && before.score !== p.score) out.push({ playerId: p.id, name: p.name, delta: p.score - before.score });
  }
  return out;
}

/** "+400" or "−200", with a real minus sign. */
export function formatDelta(delta: number): string {
  return delta > 0 ? `+${delta}` : `\u2212${Math.abs(delta)}`;
}
