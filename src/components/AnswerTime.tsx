import { ANSWER_SECS_CHOICES } from "../../shared/protocol";

/** The host's choice of how long a player gets to answer after buzzing. */
export function AnswerTime({ value, onChange, small = false }: { value: number; onChange: (secs: number) => void; small?: boolean }) {
  const choices: number[] = [...ANSWER_SECS_CHOICES];
  if (!choices.includes(value)) choices.push(value);
  return (
    <select className={`hb${small ? " small" : ""}`} aria-label="Answer time" value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {choices.sort((a, b) => a - b).map((s) => <option key={s} value={s}>{s === 0 ? "No limit" : `${s} seconds`}</option>)}
    </select>
  );
}
