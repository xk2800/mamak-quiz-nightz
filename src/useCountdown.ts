import { useEffect, useState } from "react";
import type { RoomState } from "../shared/protocol";

/**
 * Milliseconds left on a timer the server sent, ticking down locally.
 * The server says how much was left when it sent the state, so every screen
 * counts from the moment it heard, whatever its own clock says.
 */
export function useRemaining(msLeft: number | null, running: boolean): number | null {
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setEndAt(msLeft === null ? null : Date.now() + msLeft);
    setNow(Date.now());
  }, [msLeft, running]);
  useEffect(() => {
    if (endAt === null || !running) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [endAt, running]);
  if (msLeft === null || endAt === null) return null;
  return running ? Math.max(0, endAt - now) : msLeft;
}

/** Whole seconds left on the 3-2-1 before the game, or null when it isn't running. */
export function useCountdown(cd: RoomState["countdown"]): number | null {
  const ms = useRemaining(cd ? cd.msLeft : null, true);
  return ms === null ? null : Math.ceil(ms / 1000);
}

/** Game time left in milliseconds, or null outside a game. */
export function useGameClock(clock: RoomState["clock"]): { ms: number; paused: boolean } | null {
  const ms = useRemaining(clock ? clock.msLeft : null, !!clock && !clock.paused);
  return clock && ms !== null ? { ms, paused: clock.paused } : null;
}
