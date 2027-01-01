import type { RoomState } from "../shared/protocol";

export type Vibe = "tap" | "won" | "beaten" | "right" | "wrong" | "warn" | "timeUp";

/** Vibration patterns in milliseconds (buzz, pause, buzz, ...). */
export const PATTERNS: Record<Vibe, number[]> = {
  tap: [25],
  won: [120, 60, 120, 60, 240],
  beaten: [40],
  right: [60, 40, 60, 40, 180],
  wrong: [350, 120, 350],
  warn: [100, 100, 100],
  timeUp: [600],
};

/**
 * Which vibrations a state change means for the player `me`.
 * `tappedAt` is when they last pressed Buzz, so only someone who tried
 * feels the "someone else got it" pulse.
 */
export function vibesFor(prev: RoomState | null, next: RoomState, me: string, tappedAt = 0, now = Date.now()): Vibe[] {
  if (!prev || prev.code !== next.code) return [];
  const out: Vibe[] = [];
  // After Undo the buzz, right or wrong it restores isn't new, so it doesn't vibrate.
  const undo = next.undone !== prev.undone;
  const a = undo ? null : prev.current, b = undo ? null : next.current;
  if (b?.buzzer && b.buzzer !== a?.buzzer && b.k === a?.k) {
    if (b.buzzer === me) out.push("won");
    else if (now - tappedAt < 2000) out.push("beaten");
  }
  if (b && a && b.k === a.k && b.rightBy === me && a.rightBy !== me) out.push("right");
  if (!undo && next.penalty && next.penalty.id !== prev.penalty?.id && next.penalty.playerId === me) out.push("wrong");
  if (next.phase === "over" && prev.phase !== "over") out.push("timeUp");
  return out;
}
