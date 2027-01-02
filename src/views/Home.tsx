import { useState } from "react";
import { navigate } from "../router";
import { hostKey, store } from "../storage";
import { wsUrl } from "../useRoom";
import { useArrowFocus } from "../useArrowFocus";
import { TvJoin } from "./TvJoin";
import { HowTo } from "../components/HowTo";
import type { ServerMsg } from "../../shared/protocol";
import type { Level } from "../../shared/questions";
import { BoardPicker } from "../components/BoardPicker";
import { nextUnplayed } from "../played";

export function Home() {
  useArrowFocus();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [level, setLevel] = useState<Level>("medium");
  const [set, setSet] = useState(() => nextUnplayed("medium"));

  const host = () => {
    setBusy(true);
    setErr("");
    const ws = new WebSocket(wsUrl());
    ws.onopen = () => ws.send(JSON.stringify({ t: "create", level, set }));
    ws.onmessage = (e) => {
      const msg: ServerMsg = JSON.parse(e.data);
      if (msg.t === "created") {
        store.set(hostKey(msg.code), msg.token);
        ws.close();
        navigate(`/host/${msg.code}`);
      }
    };
    ws.onerror = () => { setBusy(false); setErr("Couldn't reach the game server. Try again in a moment."); };
  };

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (/^[A-Z]{4}$/.test(c)) navigate(`/play/${c}`);
    else setErr("Room codes are 4 letters.");
  };

  return (
    <main className="home">
      <h1>Mamak Quiz Night</h1>
      <p className="lede">Eight cheeky Malaysian categories, phone buzzers and a board on the TV. Get it wrong and you take a sip of your drink.</p>
      <div className="homegrid">
        <section className="card">
          <h2>Hosting?</h2>
          <p>Run the game from your laptop, then open the TV board on the big screen.</p>
          <BoardPicker level={level} set={set} nextFor={nextUnplayed} onChange={(l, n) => { setLevel(l); setSet(n); }} />
          <p className="note">Each level has 5 question sets. We start you on one you haven't played yet.</p>
          <button className="big pri" onClick={host} disabled={busy}>{busy ? "Making a room…" : "Host a game"}</button>
        </section>
        <section className="card">
          <h2>Playing?</h2>
          <p>Scan the QR code on the TV, or type the room code.</p>
          <form onSubmit={join} className="joinform">
            <input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABCD" maxLength={4} autoCapitalize="characters" autoComplete="off" aria-label="Room code" />
            <button className="big pri" type="submit">Join</button>
          </form>
        </section>
        <section className="card">
          <h2>Your own questions?</h2>
          <p>Make a set about your friends and in-jokes, or fill one from a Google Sheet. You get a 6-letter code to play it in any room.</p>
          <a className="big pri" href="/make">Make a question set</a>
        </section>
        <section className="card">
          <h2>On the TV?</h2>
          <p>Open this site in the TV's browser and type the room code to show the board.</p>
          <TvJoin compact />
        </section>
      </div>
      {err && <p className="err">{err}</p>}
      <HowTo />
    </main>
  );
}
