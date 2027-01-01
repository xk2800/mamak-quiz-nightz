import { useEffect, useRef, useState } from "react";
import type { RoomState } from "../../shared/protocol";
import { formatDelta, scoreChanges } from "../scoreChanges";

type Toast = { id: number; name: string; delta: number };

const SHOW_MS = 3500;
const MAX_SHOWN = 4;

/** Short pop-ups saying who gained or lost points, on the host laptop and the TV. */
export function ScoreToasts({ state, big = false }: { state: RoomState | null; big?: boolean }) {
  const prev = useRef<RoomState | null>(null);
  const nextId = useRef(1);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (!state) return;
    const changes = scoreChanges(prev.current, state);
    prev.current = state;
    if (changes.length === 0) return;
    const added = changes.map((c) => ({ id: nextId.current++, name: c.name, delta: c.delta }));
    setToasts((t) => [...t, ...added].slice(-MAX_SHOWN));
    const ids = new Set(added.map((a) => a.id));
    timers.current.push(setTimeout(() => setToasts((t) => t.filter((x) => !ids.has(x.id))), SHOW_MS));
  }, [state]);

  if (toasts.length === 0) return null;
  return (
    <div className={`toasts${big ? " big" : ""}`} role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.delta > 0 ? "up" : "down"}`}>
          <b>{t.name}</b> {t.delta > 0 ? "gets" : "loses"} <span className="d">{t.delta > 0 ? formatDelta(t.delta) : Math.abs(t.delta)}</span> points
        </div>
      ))}
    </div>
  );
}
