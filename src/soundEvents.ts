import type { RoomState } from "../shared/protocol";

export type SoundEvent =
  | { kind: "buzz"; player: number }
  | { kind: "right" }
  | { kind: "wrong" }
  | { kind: "start" }
  | { kind: "timeUp" };

/** Which sounds a change from one room state to the next should play. */
export function soundEvents(prev: RoomState | null, next: RoomState): SoundEvent[] {
  if (!prev || prev.code !== next.code) return [];
  if (next.undone !== prev.undone) return []; // the host pressed Undo: nothing new happened
  const out: SoundEvent[] = [];
  const a = prev.current, b = next.current;
  if (b?.buzzer && b.buzzer !== a?.buzzer && b.k === a?.k) {
    out.push({ kind: "buzz", player: Math.max(0, next.players.findIndex((p) => p.id === b.buzzer)) });
  }
  if (next.penalty && next.penalty.id !== prev.penalty?.id) out.push({ kind: "wrong" });
  // Only the host marking someone right counts, not a plain "show answer".
  if (b && a && b.k === a.k && b.rightBy && !a.rightBy) out.push({ kind: "right" });
  if (next.phase === "playing" && prev.phase === "countdown") out.push({ kind: "start" });
  if (next.phase === "over" && prev.phase !== "over") out.push({ kind: "timeUp" });
  return out;
}
