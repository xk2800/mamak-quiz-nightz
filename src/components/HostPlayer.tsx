import { useState } from "react";
import type { ClientMsg, RoomState } from "../../shared/protocol";
import { COLOURS } from "./common";
import { sipText } from "./Board";

type P = RoomState["players"][number];

/** One player's card on the host laptop: score buttons up front, the rarer fixes behind a small menu. */
export function HostPlayer({ p, index, give, send }: {
  p: P;
  index: number;
  give: number | null;
  send: (m: ClientMsg) => void;
}) {
  const [more, setMore] = useState(false);
  const [removeArmed, setRemoveArmed] = useState(false);
  const remove = () => {
    if (removeArmed) { send({ t: "removePlayer", playerId: p.id }); return; }
    setRemoveArmed(true);
    setTimeout(() => setRemoveArmed(false), 4000);
  };
  return (
    <div className="pl" style={{ "--c": COLOURS[index % COLOURS.length] } as React.CSSProperties}>
      <div className="pname">
        <span className={`dot${p.connected || p.manual ? " on" : ""}`} title={p.manual ? "No phone" : p.connected ? "Connected" : "Offline"} />
        {p.name}
        <button className="more" aria-expanded={more} aria-label={`More for ${p.name}`} onClick={() => setMore((m) => !m)}>⋯</button>
      </div>
      <div className="sc">{p.score}</div>
      <div className="sips">{sipText(p.sips)} taken</div>
      <div className="row">
        <button onClick={() => send({ t: "score", playerId: p.id, delta: -100 })}>−100</button>
        <button onClick={() => send({ t: "score", playerId: p.id, delta: 100 })}>+100</button>
      </div>
      {give !== null && (
        <div className="row"><button className="ok" onClick={() => send({ t: "score", playerId: p.id, delta: give })}>Give {give}</button></div>
      )}
      {more && (
        <div className="row small">
          <button onClick={() => send({ t: "sips", playerId: p.id, delta: -1 })} aria-label={`One sip fewer for ${p.name}`}>− sip</button>
          <button onClick={() => send({ t: "sips", playerId: p.id, delta: 1 })} aria-label={`One more sip for ${p.name}`}>+ sip</button>
          <button className={removeArmed ? "arm" : ""} onClick={remove} aria-label={`Remove ${p.name}`}>{removeArmed ? "Sure?" : "Remove"}</button>
        </div>
      )}
    </div>
  );
}
