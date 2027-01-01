import { useState } from "react";
import { navigate } from "../router";
import { useArrowFocus } from "../useArrowFocus";

/** For smart TV browsers: type the room code with the remote and get the board. */
export function TvJoin({ compact = false }: { compact?: boolean }) {
  useArrowFocus(!compact); // Home already handles the arrows when this sits inside it
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (/^[A-Z]{4}$/.test(c)) navigate(`/tv/${c}`);
    else setErr("Room codes are 4 letters, shown on the host's laptop.");
  };
  const form = (
    <form onSubmit={go} className="tvjoinform">
      <input id="tvcode" value={code} onChange={(e) => { setCode(e.target.value); setErr(""); }} placeholder="ABCD" maxLength={4}
        autoCapitalize="characters" autoComplete="off" autoFocus={!compact} aria-label="Room code for the TV board" />
      <button className="big pri" type="submit">Show board</button>
      {err && <p className="err">{err}</p>}
    </form>
  );
  if (compact) return form;
  return (
    <main className="tvjoin">
      <h1>Show the board on this TV</h1>
      <p className="lede">Type the room code from the host's laptop. Use the arrows to move and OK to confirm.</p>
      {form}
      <p className="note"><a href="/">Back to the start</a></p>
    </main>
  );
}
