import { useEffect, useRef } from "react";
import type { RoomState } from "../../shared/protocol";
import { useRemaining } from "../useCountdown";

/**
 * The answering player's time: a bar that empties and the seconds left.
 * It turns red for the last 3 seconds. onSecond fires as each of those
 * last seconds starts, so the TV can tick.
 */
export function TurnClock({ turn, big = false, onSecond }: {
  turn: RoomState["turn"];
  big?: boolean;
  onSecond?: (secs: number) => void;
}) {
  const ms = useRemaining(turn ? turn.msLeft : null, !!turn && !turn.paused);
  const secs = ms === null ? null : Math.ceil(ms / 1000);
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (secs !== null && secs !== last.current && secs > 0 && secs <= 3 && !turn?.paused) onSecond?.(secs);
    last.current = secs;
  }, [secs, turn?.paused, onSecond]);
  if (!turn || ms === null || secs === null) return null;
  const frac = turn.totalMs > 0 ? Math.max(0, Math.min(1, ms / turn.totalMs)) : 0;
  return (
    <div className={`turnclock${big ? " big" : ""}${secs <= 3 ? " low" : ""}`} role="timer" aria-label={`${secs} seconds to answer`}>
      <div className="bar"><span style={{ width: `${frac * 100}%` }} /></div>
      <b>{turn.paused ? "Paused" : `${secs}s`}</b>
    </div>
  );
}
