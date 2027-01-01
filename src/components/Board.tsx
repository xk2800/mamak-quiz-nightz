import { POINTS, SIPS, boardOf, type Level } from "../../shared/questions";

interface Props {
  level: Level;
  set: number;
  used: Record<string, true>;
  onPick?: (k: string) => void;
}

const sipText = (n: number) => `${n} sip${n === 1 ? "" : "s"}`;

/** The 6×5 grid. Tiles are buttons for the host and plain boxes on the TV. */
export function Board({ level, set, used, onPick }: Props) {
  const CATEGORIES = boardOf(level, set);
  return (
    <div className="board" aria-label="Question board" style={{ "--cols": CATEGORIES.length } as React.CSSProperties}>
      {CATEGORIES.map((c) => (
        <div className="cat" key={c.t}>
          <b>{c.t}</b>
          <small>{c.s}</small>
        </div>
      ))}
      {POINTS.flatMap((pts, r) =>
        CATEGORIES.map((c, ci) => {
          const k = `${ci}-${r}`, done = !!used[k];
          const inner = (<><span className="pts">{pts}</span><span className="sip">{sipText(SIPS[r])} if wrong</span></>);
          return onPick ? (
            <button key={k} className={`tile${done ? " done" : ""}`} onClick={() => onPick(k)} aria-label={`${c.t} for ${pts}${done ? ", done" : ""}`}>{inner}</button>
          ) : (
            <div key={k} className={`tile${done ? " done" : ""}`}>{inner}</div>
          );
        }),
      )}
    </div>
  );
}

export { sipText };
