import { useEffect, useState } from "react";
import type { RoomState } from "../shared/protocol";

/**
 * Whole seconds left on the start countdown, or null when none is running.
 * The server sends how many milliseconds were left when it sent the state, so
 * every screen counts down from the moment it heard, whatever its clock says.
 */
export function useCountdown(cd: RoomState["countdown"]): number | null {
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const msLeft = cd ? cd.msLeft : null;
  useEffect(() => {
    setEndAt(msLeft === null ? null : Date.now() + msLeft);
    setNow(Date.now());
  }, [msLeft]);
  useEffect(() => {
    if (endAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [endAt]);
  if (endAt === null) return null;
  return Math.max(0, Math.ceil((endAt - now) / 1000));
}
