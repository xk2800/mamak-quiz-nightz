import { useEffect, useMemo, useRef, useState } from "react";
import { ScoreToasts } from "../components/ScoreToasts";
import { Board, sipText } from "../components/Board";
import { COLOURS, ConnBadge, Message, Shell } from "../components/common";
import { hostKey, store } from "../storage";
import { useRoom } from "../useRoom";
import { LEVEL_NAMES, tileOf } from "../../shared/questions";
import { BoardPicker } from "../components/BoardPicker";
import { markPlayed, nextUnplayed } from "../played";
import { useCountdown, useGameClock } from "../useCountdown";
import { Clock } from "../components/Clock";
import { FinalScores } from "../components/FinalScores";
import { Countdown } from "../components/Countdown";
import { StartPanel } from "../components/StartPanel";
import { SoundCheck } from "../components/SoundCheck";

export function Host({ code }: { code: string }) {
  const token = useMemo(() => store.get(hostKey(code)), [code]);
  const join = token ? ({ t: "join", code, role: "host", token } as const) : null;
  const { state, status, error, send } = useRoom({ join });
  // Remember which set this browser has hosted, so the next game starts on a fresh one.
  const boardKey = state ? `${state.level}-${state.set}` : "";
  const [historyVersion, setHistoryVersion] = useState(0);
  useEffect(() => {
    if (state) { markPlayed(state.level, state.set); setHistoryVersion((v) => v + 1); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardKey]);
  const secsLeft = useCountdown(state?.countdown ?? null);
  const clock = useGameClock(state?.clock ?? null);
  const [endArmed, setEndArmed] = useState(false);
  const [newName, setNewName] = useState("");
  const [armed, setArmed] = useState(false);
  const armTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  if (!token) return <Message title="This room belongs to another device">Only the laptop that made room {code} can host it. <a href="/">Start a new game</a>.</Message>;
  if (error && !state) return <Message title="Can't open this room">{error} <a href="/">Start a new game</a>.</Message>;
  if (!state) return <Message title="Opening your room…" />;

  const cur = state.current;
  const tile = cur ? tileOf(state.level, state.set, cur.k) : null;
  const key = tile, q = tile?.q ?? null;
  const pts = tile?.points ?? 0;
  const name = (id: string | null) => state.players.find((p) => p.id === id)?.name ?? "Someone";
  const joinUrl = `${location.origin}/play/${code}`;

  const reset = () => {
    if (armed) { clearTimeout(armTimer.current); setArmed(false); send({ t: "reset" }); return; }
    setArmed(true);
    armTimer.current = setTimeout(() => setArmed(false), 4000);
  };

  return (
    <Shell right={<>
      <ConnBadge status={status} />
      <span className="code">Room <b>{code}</b></span>
      <span className="lvl">{LEVEL_NAMES[state.level]} · Set {state.set}</span>
      <a className="hb pri" href={`/tv/${code}`} target="_blank" rel="noreferrer">Open TV board</a>
      <button className="hb" aria-pressed={state.sound.on} onClick={() => send({ t: "sound", on: !state.sound.on })}>{state.sound.on ? "TV sound on" : "TV sound off"}</button>
      {state.sound.on && <button className="hb" onClick={() => send({ t: "soundTest" })}>Test TV sound</button>}
      <button className="hb" aria-pressed={state.phoneQuestions} onClick={() => send({ t: "phoneQuestions", on: !state.phoneQuestions })} title="Whether players' phones show the question, or only its category and points">{state.phoneQuestions ? "Questions on phones" : "Questions on TV only"}</button>
      {state.sound.on && (
        <select className="hb" aria-label="TV volume" value={String(state.sound.volume <= 0.4 ? 0.35 : state.sound.volume >= 0.9 ? 1 : 0.7)} onChange={(e) => send({ t: "sound", volume: Number(e.target.value) })}>
          <option value="0.35">Quiet</option>
          <option value="0.7">Normal</option>
          <option value="1">Loud</option>
        </select>
      )}
      {state.phase !== "lobby" && state.phase !== "countdown" && <button className="hb" onClick={() => send({ t: "lobby" })}>Back to lobby</button>}
      <button className={`hb${armed ? " arm" : ""}`} onClick={reset}>{armed ? "Tap again to reset" : "Reset game"}</button>
    </>}>
      <ScoreToasts state={state} />
      <main className="host">
        {error && <p className="err">{error}</p>}
        {state.phase !== "lobby" && state.sound.on && state.sound.tvs > 0 && state.sound.tvReady === 0 && (
          <p className="soundwarn">TV sound isn't on yet. Press OK or any button on the TV remote, or Enable sound on the TV screen, then use Test TV sound.</p>
        )}
        {state.phase === "playing" && (
          <div className="clockbar">
            <Clock clock={clock} big />
            {state.clock?.paused
              ? <button className="hb pri" onClick={() => send({ t: "resume" })}>Resume</button>
              : <button className="hb" onClick={() => send({ t: "pause" })}>Pause</button>}
            <button className="hb" onClick={() => send({ t: "addTime", minutes: 1 })}>+1 min</button>
            <button className="hb" onClick={() => send({ t: "addTime", minutes: 5 })}>+5 min</button>
            <button className={`hb${endArmed ? " arm" : ""}`} onClick={() => {
              if (endArmed) { setEndArmed(false); send({ t: "end" }); } else { setEndArmed(true); setTimeout(() => setEndArmed(false), 4000); }
            }}>{endArmed ? "Tap again to end" : "End game now"}</button>
            {state.clock?.paused && <span className="note">Paused: tiles and buzzers wait until you resume.</span>}
          </div>
        )}
        {cur && q && key ? (
          <section className="hostq">
            <div className="qtop">
              <span className="qcat">{key.cat.t}</span>
              <span className="badge">{pts} points</span>
              <span className="badge s">{sipText(key.sips)} if wrong</span>
            </div>
            {q[3] ? <img className="hpic" src={q[3]} alt="Picture clue" /> : null}
            <p className="hq">{q[0]}</p>
            <p className="peek">Answer, only on your screen: <b>{q[1]}</b> <span>{q[2]}</span></p>
            <div className="buzzbox">
              {cur.buzzer ? (
                <>
                  <p className="who"><b>{name(cur.buzzer)}</b> buzzed first</p>
                  <div className="row">
                    <button className="big ok" onClick={() => send({ t: "judge", correct: true })}>Right (+{pts})</button>
                    <button className="big bad" onClick={() => send({ t: "judge", correct: false })}>Wrong (−{pts}, takes {sipText(key.sips)})</button>
                  </div>
                </>
              ) : cur.revealed ? (
                <p className="who">Answer is showing on the TV.</p>
              ) : cur.buzzOpen ? (
                <p className="who">Buzzers are open. Waiting for someone to buzz…</p>
              ) : (
                <p className="who">Everyone has had a turn.</p>
              )}
              {cur.lockedOut.length > 0 && <p className="note">Already tried: {cur.lockedOut.map(name).join(", ")}</p>}
            </div>
            <div className="row wrap">
              {!cur.revealed && <button className="big sec" onClick={() => send({ t: "reveal" })}>Show answer on TV</button>}
              {!cur.revealed && (cur.lockedOut.length > 0 || cur.buzzer) && <button className="big sec" onClick={() => send({ t: "reopenBuzz" })}>Reset buzzers</button>}
              <button className="big pri" onClick={() => send({ t: "close", used: true })}>Back to board</button>
              <button className="big sec" onClick={() => send({ t: "close", used: false })}>Put tile back</button>
            </div>
          </section>
        ) : state.phase === "over" ? (
          <section className="hostq">
            <FinalScores players={state.players} />
            <div className="row wrap">
              <button className="big pri" onClick={() => send({ t: "addTime", minutes: 5 })}>Keep playing (+5 min)</button>
              <button className="big sec" onClick={reset}>{armed ? "Tap again for a new game" : "New game"}</button>
            </div>
          </section>
        ) : state.phase === "countdown" ? (
          <section className="hostq">
            <Countdown seconds={secsLeft} compact />
            <div className="row"><button className="big sec" onClick={() => send({ t: "lobby" })}>Cancel</button></div>
          </section>
        ) : state.phase === "lobby" ? (
          <>
            <SoundCheck sound={state.sound} onTest={() => send({ t: "soundTest" })} onSoundOn={() => send({ t: "sound", on: true })} />
            <StartPanel players={state.players.length} onStart={(minutes) => send({ t: "start", minutes })} />
            <BoardPicker level={state.level} set={state.set} historyVersion={historyVersion} nextFor={nextUnplayed} onChange={(level, set) => send({ t: "level", level, set })} />
            <p className="note">You can pick the level and set now. The board opens once the game starts.</p>
          </>
        ) : (
          <>
            <Board level={state.level} set={state.set} used={state.used} onPick={(k) => send({ t: "open", k })} />
            <BoardPicker level={state.level} set={state.set} historyVersion={historyVersion} nextFor={nextUnplayed} onChange={(level, set) => send({ t: "level", level, set })} />
            <p className="note">Switching level or set gives a fresh board. Scores and sips stay.</p>
          </>
        )}

        <section className="players">
          <div className="phead">
            <h2>Players</h2>
            <span className="note">Players join at <b>{joinUrl}</b></span>
            <span className="note">On a TV browser, open <b>{location.host}/tv/{code}</b>, or <b>{location.host}/tv</b> and type {code}</span>
          </div>
          {state.players.length === 0 && <p className="note">Nobody yet. Open the TV board so friends can scan the QR code, or add someone without a phone below.</p>}
          <div className="plist">
            {state.players.map((p, i) => (
              <div className="pl" key={p.id} style={{ "--c": COLOURS[i % COLOURS.length] } as React.CSSProperties}>
                <div className="pname">
                  <span className={`dot${p.connected || p.manual ? " on" : ""}`} title={p.manual ? "No phone" : p.connected ? "Connected" : "Offline"} />
                  {p.name}
                </div>
                <div className="sc">{p.score}</div>
                <div className="sips">{sipText(p.sips)} taken</div>
                <div className="row">
                  <button onClick={() => send({ t: "score", playerId: p.id, delta: -100 })}>−100</button>
                  <button onClick={() => send({ t: "score", playerId: p.id, delta: 100 })}>+100</button>
                </div>
                {cur && !cur.buzzer && key && (
                  <div className="row"><button className="ok" onClick={() => send({ t: "score", playerId: p.id, delta: pts })}>Give {pts}</button></div>
                )}
                <div className="row small">
                  <button onClick={() => send({ t: "sips", playerId: p.id, delta: -1 })} aria-label={`One sip fewer for ${p.name}`}>− sip</button>
                  <button onClick={() => send({ t: "sips", playerId: p.id, delta: 1 })} aria-label={`One more sip for ${p.name}`}>+ sip</button>
                  <button onClick={() => send({ t: "removePlayer", playerId: p.id })} aria-label={`Remove ${p.name}`}>Remove</button>
                </div>
              </div>
            ))}
          </div>
          <form className="addp" onSubmit={(e) => { e.preventDefault(); if (newName.trim()) { send({ t: "addPlayer", name: newName }); setNewName(""); } }}>
            <input id="newName" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Add a player without a phone" maxLength={20} aria-label="New player name" />
            <button className="hb pri" type="submit">Add</button>
          </form>
        </section>
      </main>
    </Shell>
  );
}
