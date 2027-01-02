import { useState } from "react";
import { isSetCode } from "../../shared/custom";
import { mySets } from "../customSets";

/**
 * Lets the host play a question set someone made: by its 6-letter share code,
 * or from the sets made on this browser. Links to the editor to make a new one.
 */
export function CustomSetPicker({ custom, onUse }: { custom: { code: string; name: string } | null; onUse: (code: string) => void }) {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const mine = mySets();
  const use = (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!isSetCode(c)) { setErr("Set codes are 6 letters."); return; }
    setErr("");
    onUse(c);
    setCode("");
  };
  return (
    <div className="picker customsets">
      <div className="levels">
        <span>Your own questions</span>
        {custom && <span className="note">Playing <b>{custom.name}</b> (code {custom.code})</span>}
      </div>
      <form className="row wrap" onSubmit={use}>
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Set code" maxLength={6} autoCapitalize="characters" autoComplete="off" aria-label="Question set code" />
        <button className="hb pri" type="submit">Play this set</button>
        <a className="hb" href="/make" target="_blank" rel="noreferrer">Make a new set</a>
      </form>
      {err && <p className="err">{err}</p>}
      {mine.length > 0 && (
        <ul className="mysets">
          {mine.map((s) => (
            <li key={s.code}>
              <span><b>{s.name}</b> <small>{s.code}</small></span>
              <button className={`hb small${custom?.code === s.code ? " arm" : ""}`} onClick={() => onUse(s.code)}>{custom?.code === s.code ? "Playing" : "Play"}</button>
              <a className="hb small" href={`/make/${s.code}`} target="_blank" rel="noreferrer">Edit</a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
