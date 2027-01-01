import { useState } from "react";
import { sipText } from "../components/Board";
import { ConnBadge, Message } from "../components/common";
import { playerKey, store } from "../storage";
import { useRoom } from "../useRoom";
import type { ClientMsg, ServerMsg } from "../../shared/protocol";
import { LEVEL_NAMES, tileOf } from "../../shared/questions";
import { HowTo } from "../components/HowTo";
import { usePenalty } from "../usePenalty";
import { useCountdown, useGameClock } from "../useCountdown";
import { Clock } from "../components/Clock";
import { ranked, winnerLine } from "../components/FinalScores";
import { Countdown } from "../components/Countdown";

export function Play({ code }: { code: string }) {
  const [token, setToken] = useState(() => store.get(playerKey(code)));
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [me, setMe] = useState<string | null>(null);

  const join: ClientMsg | null = token || submitted ? { t: "join", code, role: "player", token, name: submitted ?? undefined } : null;
  const onMessage = (msg: ServerMsg) => {
    if (msg.t === "joined" && msg.playerId) {
      store.set(playerKey(code), msg.token);
      setToken(msg.token);
      setMe(msg.playerId);
    }
  };
  const { state, status, error, send } = useRoom({ join, onMessage });
  const penalty = usePenalty(state?.penalty ?? null);
  const secsLeft = useCountdown(state?.countdown ?? null);
  const clock = useGameClock(state?.clock ?? null);

  if (!join || (error && !state && !token)) {
    return (
      <main className="msg">
        <h2>Join room {code}</h2>
        <form className="joinform col" onSubmit={(e) => { e.preventDefault(); if (name.trim()) setSubmitted(name.trim()); }}>
          <input id="pname" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" maxLength={20} autoFocus aria-label="Your name" />
          <button className="big pri" type="submit">Let's go</button>
        </form>
        {error && <p className="err">{error}</p>}
      </main>
    );
  }
  if (error && !state) {
    return <Message title="Can't join">{error} <button className="hb" onClick={() => { store.del(playerKey(code)); setToken(undefined); setSubmitted(null); }}>Join as someone new</button></Message>;
  }
  if (!state || !me) return <Message title="Joining…" />;

  const self = state.players.find((p) => p.id === me);
  if (!self) {
    return <Message title="You were removed from this game"><button className="hb" onClick={() => { store.del(playerKey(code)); location.reload(); }}>Join again</button></Message>;
  }

  const cur = state.current;
  const key = cur ? tileOf(state.level, state.set, cur.k) : null;
  const locked = !!cur?.lockedOut.includes(me);
  const canBuzz = !!cur && cur.buzzOpen && !cur.buzzer && !locked && !cur.revealed;
  const buzzerName = state.players.find((p) => p.id === cur?.buzzer)?.name;

  let label = state.clock?.paused ? "Game paused" : "Wait for the next question";
  if (cur?.revealed) label = "Answer is on the TV";
  else if (cur?.buzzer === me) label = "You buzzed first! Answer now";
  else if (cur?.buzzer) label = `${buzzerName} got it first`;
  else if (locked) label = "You've had your turn on this one";
  else if (canBuzz) label = "BUZZ!";

  const buzz = () => {
    if (!canBuzz) return;
    send({ t: "buzz" });
    try { navigator.vibrate?.(60); } catch { /* not supported */ }
  };

  if (state.phase === "over") {
    const order = ranked(state.players);
    const place = order.findIndex((p) => p.id === me) + 1;
    const totalSips = state.players.reduce((n, p) => n + p.sips, 0);
    return (
      <main className="play">
        <header className="playtop">
          <span><b>{self.name}</b> · room {code}</span>
          <ConnBadge status={status} />
        </header>
        <section className="final mine">
          <h2>Time's up!</h2>
          <p className="winner">{winnerLine(state.players)}</p>
          <div className="mystats">
            <div><span className="sc">{place > 0 ? `#${place}` : "-"}</span><small>your place</small></div>
            <div><span className="sc">{self.score}</span><small>points</small></div>
            <div><span className="sc">{self.sips}</span><small>{self.sips === 1 ? "sip" : "sips"} taken</small></div>
          </div>
          <p className="note">Sips taken by everyone: {totalSips}</p>
        </section>
      </main>
    );
  }

  if (state.phase !== "playing") {
    return (
      <main className="play">
        <header className="playtop">
          <span><b>{self.name}</b> · room {code}</span>
          <ConnBadge status={status} />
        </header>
        {state.phase === "countdown" ? (
          <Countdown seconds={secsLeft} compact />
        ) : (
          <>
            <p className="ready">You're in! The host will start the game soon.</p>
            <HowTo />
          </>
        )}
      </main>
    );
  }

  return (
    <main className={`play${cur?.buzzer === me ? " won" : ""}`}>
      <header className="playtop">
        <span><b>{self.name}</b> · room {code} · {LEVEL_NAMES[state.level]} set {state.set}</span>
        <Clock clock={clock} />
        <ConnBadge status={status} />
      </header>
      <div className="mystats">
        <div><span className="sc">{self.score}</span><small>points</small></div>
        <div><span className="sc">{self.sips}</span><small>{self.sips === 1 ? "sip" : "sips"} taken</small></div>
      </div>
      {cur && key && (
        <p className="pq"><b>{key.cat.t} · {key.points}</b>{key.q[3] ? <img className="ppic" src={key.q[3]} alt="Picture clue" /> : null}{key.q[0]}</p>
      )}
      {penalty?.playerId === me && (
        <div className="penalty mine" role="alert">Wrong answer! Take {sipText(penalty.sips)} of your drink.</div>
      )}
      <button className={`buzz${canBuzz ? " live" : ""}`} onClick={buzz} disabled={!canBuzz} aria-live="polite">{label}</button>
      {key && <p className="note">Wrong answer on this one: lose {key.points} points and take {sipText(key.sips)} of your drink.</p>}
    </main>
  );
}
