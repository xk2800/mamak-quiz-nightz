import { LEVELS, LEVEL_NAMES, SET_COUNT, type Level } from "../../shared/questions";
import { playedSets } from "../played";

interface Props {
  level: Level;
  set: number;
  onChange: (level: Level, set: number) => void;
  /** Picking a new level jumps to its next unplayed set. */
  nextFor: (level: Level) => number;
}

/** Difficulty and question set buttons, with sets you've already hosted marked. */
export function BoardPicker({ level, set, onChange, nextFor }: Props) {
  const played = playedSets(level);
  return (
    <div className="picker">
      <div className="levels" role="group" aria-label="Difficulty">
        <span>Difficulty</span>
        {LEVELS.map((l) => (
          <button key={l} type="button" className={l === level ? "on" : ""} aria-pressed={l === level} onClick={() => onChange(l, nextFor(l))}>{LEVEL_NAMES[l]}</button>
        ))}
      </div>
      <div className="levels" role="group" aria-label="Question set">
        <span>Question set</span>
        {Array.from({ length: SET_COUNT }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" className={`${n === set ? "on" : ""}${played.includes(n) && n !== set ? " played" : ""}`} aria-pressed={n === set}
            title={played.includes(n) ? "You've played this set" : "Not played yet"} onClick={() => onChange(level, n)}>
            {n}{played.includes(n) && n !== set ? " ✓" : ""}
          </button>
        ))}
      </div>
    </div>
  );
}
