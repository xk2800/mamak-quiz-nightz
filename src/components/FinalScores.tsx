import type { PublicPlayer } from "../../shared/protocol";
import { COLOURS } from "./common";
import { sipText } from "./Board";

/** Players by score, highest first, keeping join order for ties. */
export function ranked(players: PublicPlayer[]) {
  return players.map((p, i) => ({ ...p, colour: COLOURS[i % COLOURS.length] })).sort((a, b) => b.score - a.score);
}

/** Everyone sharing the top score, or nobody if nobody has played. */
export function winners(players: PublicPlayer[]) {
  if (players.length === 0) return [];
  const top = Math.max(...players.map((p) => p.score));
  return players.filter((p) => p.score === top);
}

export function winnerLine(players: PublicPlayer[]) {
  const w = winners(players);
  if (w.length === 0) return "Nobody played this time.";
  if (w.length === 1) return `${w[0].name} wins with ${w[0].score} points!`;
  return `It's a tie: ${w.map((p) => p.name).join(" and ")} with ${w[0].score} points!`;
}

/** The final scoreboard for the TV and the host's laptop. */
export function FinalScores({ players }: { players: PublicPlayer[] }) {
  const totalSips = players.reduce((n, p) => n + p.sips, 0);
  return (
    <section className="final" aria-label="Final scores">
      <h2>Time's up!</h2>
      <p className="winner">{winnerLine(players)}</p>
      <ol className="ranking">
        {ranked(players).map((p, i) => (
          <li key={p.id} style={{ "--c": p.colour, "--d": `${600 + (players.length - 1 - i) * 350}ms` } as React.CSSProperties}>
            <span className="rank">{i + 1}</span>
            <span className="pname">{p.name}</span>
            <span className="sc">{p.score}</span>
            <span className="sips">{sipText(p.sips)}</span>
          </li>
        ))}
      </ol>
      <p className="note big">Sips taken altogether: {totalSips}</p>
    </section>
  );
}
