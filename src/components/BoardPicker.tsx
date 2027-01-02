import { LEVELS, LEVEL_NAMES, SET_COUNT, type Level } from "../../shared/questions";
import { playedSets } from "../played";

interface Props {
  level: Level;
  set: number;
  onChange: (level: Level, set: number) => void;
  /** Picking a new level jumps to its next unplayed set. */
  nextFor: (level: Level) => number;
  /** Bump this after the played history changes so the ticks re-read it. */
  historyVersion?: number;
  /** True while the room plays a custom set, so no built-in button shows as picked. */
  custom?: boolean;
}

/** Difficulty and question set buttons, with sets you've already hosted marked. */
export function BoardPicker({ level, set, onChange, nextFor, historyVersion, custom = false }: Props) {
  // historyVersion is only here to re-read the stored history after it changes.
  void historyVersion;
  const played = playedSets(level);
  return (
    <div className="picker">
      <div className="levels" role="group" aria-label="Difficulty">
        <span>Difficulty</span>
        {LEVELS.map((l) => (
          <button key={l} type="button" className={l === level && !custom ? "on" : ""} aria-pressed={l === level && !custom} onClick={() => { if (l !== level || custom) onChange(l, l === level ? set : nextFor(l)); }}>{LEVEL_NAMES[l]}</button>
        ))}
      </div>
      <div className="levels" role="group" aria-label="Question set">
        <span>Question set</span>
        {Array.from({ length: SET_COUNT }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" className={`${n === set && !custom ? "on" : ""}${played.includes(n) && n !== set ? " played" : ""}`} aria-pressed={n === set && !custom}
            title={played.includes(n) ? "You've played this set" : "Not played yet"} onClick={() => onChange(level, n)}>
            {n}{played.includes(n) && n !== set ? " ✓" : ""}
          </button>
        ))}
      </div>
    </div>
  );
}
