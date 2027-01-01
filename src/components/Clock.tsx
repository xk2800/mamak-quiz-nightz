/** "12:34", or "1:02:03" past an hour. */
export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  const mm = h ? String(m).padStart(2, "0") : String(m);
  return `${h ? `${h}:` : ""}${mm}:${String(s).padStart(2, "0")}`;
}

/** The game clock badge: time left, red and pulsing in the last minute. */
export function Clock({ clock, big = false }: { clock: { ms: number; paused: boolean } | null; big?: boolean }) {
  if (!clock) return null;
  const warn = clock.ms <= 60_000;
  return (
    <span className={`clock${warn ? " warn" : ""}${clock.paused ? " paused" : ""}${big ? " big" : ""}`} role="timer" aria-label={`${formatClock(clock.ms)} left${clock.paused ? ", paused" : ""}`}>
      {clock.paused ? "Paused · " : ""}{formatClock(clock.ms)} left
    </span>
  );
}
