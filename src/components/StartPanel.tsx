import { useState } from "react";
import { GAME_MINUTES_DEFAULT, GAME_MINUTES_MAX, INTRO_SECONDS } from "../../shared/protocol";
import { store } from "../storage";

const KEY = "mq-game-minutes";
const PRESETS = [15, 30, 45, 60];

function saved(): number {
  const n = Number(store.get(KEY));
  return Number.isInteger(n) && n >= 1 && n <= GAME_MINUTES_MAX ? n : GAME_MINUTES_DEFAULT;
}

/** Host control in the lobby: choose how long the game lasts and start it. */
export function StartPanel({ players, onStart }: { players: number; onStart: (minutes: number) => void }) {
  const [mins, setMins] = useState(saved);
  const pick = (n: number) => { const v = Math.min(GAME_MINUTES_MAX, Math.max(1, Math.round(n) || 1)); setMins(v); store.set(KEY, String(v)); };
  return (
    <section className="startpanel" aria-label="Start the game">
      <h2>Ready when you are</h2>
      <p className="note">Phones and the TV are showing the rules and the join code. {players === 0 ? "Nobody has joined yet." : `${players} ${players === 1 ? "player is" : "players are"} in.`}</p>
      <div className="levels" role="group" aria-label="Game length">
        <span>Game length</span>
        {PRESETS.map((n) => (
          <button key={n} type="button" className={n === mins ? "on" : ""} aria-pressed={n === mins} onClick={() => pick(n)}>{n} min</button>
        ))}
        <label className="custom">
          <input type="number" min={1} max={GAME_MINUTES_MAX} step={1} value={mins} onChange={(e) => pick(Number(e.target.value))} aria-label="Game length in minutes" />
          <span>minutes</span>
        </label>
      </div>
      <button className="big pri" onClick={() => onStart(mins)}>Start game ({mins} min)</button>
      <p className="note">A {INTRO_SECONDS}-second countdown shows on every screen, then the game clock starts. You can pause it or add time.</p>
    </section>
  );
}
