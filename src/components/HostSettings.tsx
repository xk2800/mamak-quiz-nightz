import { useEffect, useRef, useState } from "react";
import type { ClientMsg, RoomState } from "../../shared/protocol";
import { AnswerTime } from "./AnswerTime";

/**
 * One Settings button in the host's top bar, opening a small panel with the
 * things a host sets once or rarely: TV sound, volume, questions on phones,
 * back to lobby and reset.
 */
export function HostSettings({ state, send, onReset, resetArmed }: {
  state: RoomState;
  send: (m: ClientMsg) => void;
  onReset: () => void;
  resetArmed: boolean;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("pointerdown", away); window.removeEventListener("keydown", esc); };
  }, [open]);

  const vol = state.sound.volume <= 0.4 ? "0.35" : state.sound.volume >= 0.9 ? "1" : "0.7";
  return (
    <div className="settings" ref={box}>
      <button className="hb" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}>Settings</button>
      {open && (
        <div className="settingspanel" role="menu">
          <label className="srow">
            <span>TV sound</span>
            <button className="hb small" aria-pressed={state.sound.on} onClick={() => send({ t: "sound", on: !state.sound.on })}>{state.sound.on ? "On" : "Off"}</button>
          </label>
          {state.sound.on && (
            <label className="srow">
              <span>Volume</span>
              <select className="hb small" value={vol} onChange={(e) => send({ t: "sound", volume: Number(e.target.value) })}>
                <option value="0.35">Quiet</option>
                <option value="0.7">Normal</option>
                <option value="1">Loud</option>
              </select>
            </label>
          )}
          {state.sound.on && <button className="hb small" onClick={() => send({ t: "soundTest" })}>Play test sound on the TV</button>}
          <label className="srow">
            <span>Time to answer</span>
            <AnswerTime small value={state.answerSecs} onChange={(secs) => send({ t: "answerTime", secs })} />
          </label>
          <label className="srow">
            <span>Questions on phones</span>
            <button className="hb small" aria-pressed={state.phoneQuestions} onClick={() => send({ t: "phoneQuestions", on: !state.phoneQuestions })}>{state.phoneQuestions ? "Shown" : "TV only"}</button>
          </label>
          <hr />
          {state.phase !== "lobby" && state.phase !== "countdown" && (
            <button className="hb small" onClick={() => { send({ t: "lobby" }); setOpen(false); }}>Back to lobby</button>
          )}
          <button className={`hb small${resetArmed ? " arm" : ""}`} onClick={onReset}>{resetArmed ? "Tap again to reset everything" : "Reset game (scores and board)"}</button>
          <p className="note">Keys: R right · W wrong · Space show answer · A peek at answer · Enter back to board · U undo</p>
        </div>
      )}
    </div>
  );
}
