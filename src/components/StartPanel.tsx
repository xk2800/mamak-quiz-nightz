import { useState } from "react";
import { COUNTDOWN_DEFAULT, COUNTDOWN_MAX } from "../../shared/protocol";
import { store } from "../storage";

const KEY = "mq-countdown";
const PRESETS = [5, 10, 30, 60];

function saved(): number {
  const n = Number(store.get(KEY));
  return Number.isInteger(n) && n >= 0 && n <= COUNTDOWN_MAX ? n : COUNTDOWN_DEFAULT;
}

/** Host control in the lobby: choose the countdown length and start the game. */
export function StartPanel({ players, onStart }: { players: number; onStart: (seconds: number) => void }) {
  const [secs, setSecs] = useState(saved);
  const pick = (n: number) => { const v = Math.min(COUNTDOWN_MAX, Math.max(0, Math.round(n))); setSecs(v); store.set(KEY, String(v)); };
  return (
    <section className="startpanel" aria-label="Start the game">
      <h2>Ready when you are</h2>
      <p className="note">Phones and the TV are showing the rules and the join code. {players === 0 ? "Nobody has joined yet." : `${players} ${players === 1 ? "player is" : "players are"} in.`}</p>
      <div className="levels" role="group" aria-label="Countdown length">
        <span>Countdown</span>
        {PRESETS.map((n) => (
          <button key={n} type="button" className={n === secs ? "on" : ""} aria-pressed={n === secs} onClick={() => pick(n)}>{n}s</button>
        ))}
        <label className="custom">
          <input type="number" min={0} max={COUNTDOWN_MAX} step={1} value={secs} onChange={(e) => pick(Number(e.target.value) || 0)} aria-label="Countdown in seconds" />
          <span>seconds</span>
        </label>
      </div>
      <button className="big pri" onClick={() => onStart(secs)}>{secs > 0 ? `Start game (${secs}s countdown)` : "Start game now"}</button>
    </section>
  );
}
