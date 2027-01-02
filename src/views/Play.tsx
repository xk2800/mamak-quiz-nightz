import { useEffect, useRef, useState } from "react";
import { boardLabel, useBoard } from "../customSets";
import { TurnClock } from "../components/TurnClock";
import { placeLine } from "../place";
import { sipText } from "../components/Board";
import { ConnBadge, Message } from "../components/common";
import { playerKey, store } from "../storage";
import { useRoom } from "../useRoom";
import type { ClientMsg, RoomState, ServerMsg } from "../../shared/protocol";
import { canTick, canVibrate, setVibrationOn, vibrate, vibrationOn } from "../vibrate";
import { vibesFor } from "../vibeEvents";

/** Vibration on/off, only on phones that can vibrate (not iPhones). */
function VibeToggle({ onChange }: { onChange?: (on: boolean) => void }) {
  const [on, setOn] = useState(vibrationOn);
  const vib = canVibrate(), tick = !vib && canTick();
  if (!vib && !tick) return null;
  const flip = () => { setVibrationOn(!on); setOn(!on); onChange?.(!on); if (!on) vibrate("tap"); };
  // On iPhones only the Buzz tap can give a tick, so say so.
  const name = vib ? "Vibration" : "Buzz tick";
  return <button className="hb small" aria-pressed={on} onClick={flip}>{name} {on ? "on" : "off"}</button>;
}

/** An invisible native switch over the Buzz button, so an iPhone tap gives a haptic tick. */
function TickSwitch({ onTap }: { onTap: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.setAttribute("switch", ""); }, []);
  return <input ref={ref} type="checkbox" className="ticker" aria-hidden="true" tabIndex={-1} onChange={onTap} />;
}
import { tileIn } from "../../shared/questions";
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
  const { board, failed: boardFailed } = useBoard(state);
  const penalty = usePenalty(state?.penalty ?? null);
  const secsLeft = useCountdown(state?.countdown ?? null);
  const clock = useGameClock(state?.clock ?? null);
  const tappedAt = useRef(0);
  const [tickOn, setTickOn] = useState(() => canTick() && vibrationOn());
  const prevState = useRef<RoomState | null>(null);
  const prevMs = useRef<number | null>(null);
  useEffect(() => {
    if (!state || !me) return;
    for (const v of vibesFor(prevState.current, state, me, tappedAt.current)) vibrate(v);
    prevState.current = state;
  }, [state, me]);
  useEffect(() => {
    const ms = clock && state?.phase === "playing" && !clock.paused ? clock.ms : null;
    if (ms !== null && prevMs.current !== null && prevMs.current > 60_000 && ms <= 60_000 && ms > 0) vibrate("warn");
    prevMs.current = ms;
  }, [clock, state?.phase]);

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
  const key = cur ? tileIn(board, cur.k) : null;
  const locked = !!cur?.lockedOut.includes(me);
  const inLine = cur ? cur.queue.indexOf(me) : -1;
  const paused = !!state.clock?.paused;
  // Free to buzz, or someone else is answering and you can join the line behind them.
  const canBuzz = !!cur && !cur.revealed && !locked && !paused && inLine < 0 &&
    ((cur.buzzOpen && !cur.buzzer) || (!!cur.buzzer && cur.buzzer !== me));
  const joinsLine = canBuzz && !!cur?.buzzer;
  const buzzerName = state.players.find((p) => p.id === cur?.buzzer)?.name;

  let label = state.clock?.paused ? "Game paused" : "Wait for the next question";
  let why = state.clock?.paused ? "The host has paused the clock. Buzzing comes back when they resume." : "The host is picking the next tile.";
  if (cur?.rightBy === me) { label = "You got it!"; why = key ? `+${key.points} points` : ""; }
  else if (cur?.revealed) { label = "Answer is on the TV"; why = "This one is done. Wait for the next tile."; }
  else if (cur?.buzzer === me) { label = "Your turn! Answer now"; why = state.turn ? "Say your answer out loud before your time runs out." : "Say your answer out loud for the host."; }
  else if (inLine >= 0) { label = inLine === 0 ? "You're next in line" : `You're number ${inLine + 1} in line`; why = `If ${buzzerName} gets it wrong, the next in line gets a turn.`; }
  else if (joinsLine) { label = "Buzz to get in line"; why = `${buzzerName} is answering. Buzz now to go next if they get it wrong.`; }
  else if (cur?.buzzer && locked) { label = "You've had your turn on this one"; why = `${buzzerName} is answering now.`; }
  else if (cur?.buzzer) { label = `${buzzerName} is answering`; why = "If they get it wrong, buzzing opens again for everyone else."; }
  else if (cur && !cur.buzzOpen) { label = "Everyone has had a turn"; why = "The host will show the answer."; }
  else if (locked) { label = "You've had your turn on this one"; why = "You already tried this question. Others can still buzz."; }
  else if (state.clock?.paused && cur) { label = "Game paused"; }
  else if (canBuzz) { label = "BUZZ!"; why = ""; }
  const standing = placeLine(state.players, me);

  const buzz = () => {
    if (!canBuzz) return;
    tappedAt.current = Date.now();
    send({ t: "buzz" });
    vibrate("tap");
  };

  if (state.phase === "over") {
    const order = ranked(state.players);
    const place = order.findIndex((p) => p.id === me) + 1;
    const totalSips = state.players.reduce((n, p) => n + p.sips, 0);
    return (
      <main className="play">
        <header className="playtop">
          <span><b>{self.name}</b> · room {code}</span>
          <VibeToggle onChange={(on) => setTickOn(on && canTick())} />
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
          <VibeToggle onChange={(on) => setTickOn(on && canTick())} />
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
        <span><b>{self.name}</b> · room {code} · {boardLabel(state)}</span>
        <Clock clock={clock} />
        <VibeToggle onChange={(on) => setTickOn(on && canTick())} />
        <ConnBadge status={status} />
      </header>
      <div className="mystats">
        <div><span className="sc">{self.score}</span><small>points</small></div>
        <div><span className="sc">{self.sips}</span><small>{self.sips === 1 ? "sip" : "sips"} taken</small></div>
      </div>
      <p className="standing" role="status">{standing}</p>
      {cur && !key && boardFailed && <p className="pq">Couldn't load this question here, so look at the TV. Trying again…</p>}
      {cur && key && (state.phoneQuestions ? (
        <p className="pq"><b>{key.cat.t} · {key.points}</b>{key.q[3] ? <img className="ppic" src={key.q[3]} alt="Picture clue" /> : null}{key.q[0]}</p>
      ) : (
        <p className="pq"><b>{key.cat.t} · {key.points}</b>Look at the TV for the question.</p>
      ))}
      {penalty?.playerId === me && (
        <div className="penalty mine" role="alert">{penalty.timedOut ? "Time's up!" : "Wrong answer!"} Take {sipText(penalty.sips)} of your drink.</div>
      )}
      {cur?.buzzer === me && state.turn?.playerId === me && <TurnClock turn={state.turn} big />}
      <div className="buzzwrap">
        <button className={`buzz${canBuzz ? " live" : ""}`} onClick={buzz} disabled={!canBuzz} aria-live="polite">{label}</button>
        {tickOn && canBuzz && <TickSwitch onTap={buzz} />}
      </div>
      {why && <p className="why">{why}</p>}
      {key && <p className="note">Wrong answer on this one: lose {key.points} points and take {sipText(key.sips)} of your drink.</p>}
    </main>
  );
}
