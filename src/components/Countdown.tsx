/** The big start countdown shown on the TV, the host's laptop and every phone. */
export function Countdown({ seconds, compact = false }: { seconds: number | null; compact?: boolean }) {
  return (
    <div className={`countdown${compact ? " compact" : ""}`} role="timer" aria-live="polite">
      <p>Game starts in</p>
      <span key={seconds ?? "go"}>{seconds && seconds > 0 ? seconds : "Go!"}</span>
    </div>
  );
}
