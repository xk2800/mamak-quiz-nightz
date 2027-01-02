import { useEffect, useMemo, useRef, useState } from "react";
import { CustomSetPicker } from "../components/CustomSetPicker";
import { boardLabel, useBoard } from "../customSets";
import { ScoreToasts } from "../components/ScoreToasts";
import { Board, sipText } from "../components/Board";
import { ConnBadge, Message, Shell } from "../components/common";
import { hostKey, store } from "../storage";
import { useRoom } from "../useRoom";
import { tileIn } from "../../shared/questions";
import { BoardPicker } from "../components/BoardPicker";
import { markPlayed, nextUnplayed } from "../played";
import { useCountdown, useGameClock } from "../useCountdown";
import { Clock } from "../components/Clock";
import { FinalScores } from "../components/FinalScores";
import { Countdown } from "../components/Countdown";
import { StartPanel } from "../components/StartPanel";
import { SoundCheck } from "../components/SoundCheck";
import { HostSettings } from "../components/HostSettings";
import { HostPlayer } from "../components/HostPlayer";
import { useHostKeys } from "../useHostKeys";
import { TurnClock } from "../components/TurnClock";
import { AnswerTime } from "../components/AnswerTime";

export function Host({ code }: { code: string }) {
  const token = useMemo(() => store.get(hostKey(code)), [code]);
  const join = token ? ({ t: "join", code, role: "host", token } as const) : null;
  const { state, status, error, send } = useRoom({ join });
  const { board, failed: boardFailed } = useBoard(state);
  // Remember which set this browser has hosted, so the next game starts on a fresh one.
  const boardKey = state ? (state.custom ? `c-${state.custom.code}` : `${state.level}-${state.set}`) : "";
  const [historyVersion, setHistoryVersion] = useState(0);
  useEffect(() => {
    if (state && !state.custom) { markPlayed(state.level, state.set); setHistoryVersion((v) => v + 1); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardKey]);
  const secsLeft = useCountdown(state?.countdown ?? null);
  const clock = useGameClock(state?.clock ?? null);
  const [endArmed, setEndArmed] = useState(false);
  const [newName, setNewName] = useState("");
  const [armed, setArmed] = useState(false);
  const armTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The answer stays covered on the laptop until the host peeks.
  const [peek, setPeek] = useState(false);
  const openK = state?.current?.k ?? null;
  useEffect(() => { setPeek(false); }, [openK]);
  // After Right, go back to the board by itself, unless the host wants to stay.
  const AUTO_BACK_SECS = 4;
  const rightKey = state?.current?.rightBy ? `${state.current.k}:${state.current.rightBy}` : null;
  const [autoLeft, setAutoLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!rightKey) { setAutoLeft(null); return; }
    setAutoLeft(AUTO_BACK_SECS);
    const iv = setInterval(() => setAutoLeft((n) => (n === null ? null : Math.max(0, n - 1))), 1000);
    return () => clearInterval(iv);
  }, [rightKey]);
  useEffect(() => {
    // If the connection is down, wait at zero and go back once it returns.
    if (autoLeft === 0 && rightKey && status === "online") { setAutoLeft(null); send({ t: "close", used: true }); }
  }, [autoLeft, rightKey, send, status]);
  // Keyboard shortcuts. Hooks must run on every render, so this sits above the early returns.
  const live = state?.current ?? null;
  useHostKeys({
    r: () => { if (live?.buzzer && !live.rightBy && !live.revealed) send({ t: "judge", correct: true }); },
    w: () => { if (live?.buzzer && !live.rightBy && !live.revealed) send({ t: "judge", correct: false }); },
    Space: () => { if (live && !live.revealed) send({ t: "reveal" }); },
    a: () => setPeek((x) => !x),
    Enter: () => { if (live) send({ t: "close", used: true }); },
    u: () => { if (state?.lastJudge) { setAutoLeft(null); send({ t: "undo" }); } },
  });

  if (!token) return <Message title="This room belongs to another device">Only the laptop that made room {code} can host it. <a href="/">Start a new game</a>.</Message>;
  if (error && !state) return <Message title="Can't open this room">{error} <a href="/">Start a new game</a>.</Message>;
  if (!state) return <Message title="Opening your room…" />;

  const cur = state.current;
  const tile = cur ? tileIn(board, cur.k) : null;
  const key = tile, q = tile?.q ?? null;
  const pts = tile?.points ?? 0;
  const name = (id: string | null) => state.players.find((p) => p.id === id)?.name ?? "Someone";
  const joinUrl = `${location.origin}/play/${code}`;

  const undoBar = state.lastJudge && (
    <div className="undobar">
      <span><b>{name(state.lastJudge.playerId)}</b> {state.lastJudge.correct ? `marked Right (+${state.lastJudge.points})` : `${state.lastJudge.timedOut ? "ran out of time" : "marked Wrong"} (−${state.lastJudge.points}, ${sipText(state.lastJudge.sips)})`}</span>
      <button className="hb small" onClick={() => { setAutoLeft(null); send({ t: "undo" }); }}>Undo</button>
    </div>
  );

  const reset = () => {
    if (armed) { clearTimeout(armTimer.current); setArmed(false); send({ t: "reset" }); return; }
    setArmed(true);
    armTimer.current = setTimeout(() => setArmed(false), 4000);
  };

  return (
    <Shell right={<>
      <ConnBadge status={status} />
      <span className="code">Room <b>{code}</b></span>
      <span className="lvl">{boardLabel(state)}</span>
      <a className="hb pri" href={`/tv/${code}`} target="_blank" rel="noreferrer">Open TV board</a>
      <HostSettings state={state} send={send} onReset={reset} resetArmed={armed} />
    </>}>
      <ScoreToasts state={state} />
      <main className="host">
        {error && <p className="err">{error}</p>}
        {state.phase !== "lobby" && state.sound.on && state.sound.tvs > 0 && state.sound.tvReady === 0 && (
          <p className="soundwarn">TV sound isn't on yet. Press OK or any button on the TV remote, or Enable sound on the TV screen, then play a test sound from Settings.</p>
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
        {undoBar}
        {cur && q && key ? (
          <section className="hostq">
            <div className="qtop">
              <span className="qcat">{key.cat.t}</span>
              <span className="badge">{pts} points</span>
              <span className="badge s">{sipText(key.sips)} if wrong</span>
            </div>
            {q[3] ? <img className="hpic" src={q[3]} alt="Picture clue" /> : null}
            <p className="hq">{q[0]}</p>
            {peek || cur.revealed ? (
              <button className="peek open" onClick={() => setPeek(false)} title="Tap to cover the answer">Answer: <b>{q[1]}</b> <span>{q[2]}</span></button>
            ) : (
              <button className="peek" onClick={() => setPeek(true)}>Tap to peek at the answer (A). Only your screen shows it.</button>
            )}
            <div className="buzzbox">
              {cur.rightBy ? (
                <>
                  <p className="who"><b>{name(cur.rightBy)}</b> got it right!</p>
                  {autoLeft !== null && autoLeft > 0 && (
                    <p className="note">Back to the board in {autoLeft}… <button className="hb small" onClick={() => setAutoLeft(null)}>Stay here</button></p>
                  )}
                </>
              ) : cur.buzzer ? (
                <>
                  <p className="who"><b>{name(cur.buzzer)}</b> is answering</p>
                  {state.turn && (
                    <div className="row turnrow">
                      <TurnClock turn={state.turn} />
                      <button className="hb small" onClick={() => send({ t: "moreTime", secs: 5 })}>+5 seconds</button>
                    </div>
                  )}
                  <div className="row">
                    <button className="big ok" onClick={() => send({ t: "judge", correct: true })}>Right (+{pts}) <kbd>R</kbd></button>
                    <button className="big bad" onClick={() => send({ t: "judge", correct: false })}>Wrong (−{pts}, takes {sipText(key.sips)}) <kbd>W</kbd></button>
                  </div>
                </>
              ) : cur.revealed ? (
                <p className="who">Answer is showing on the TV.</p>
              ) : cur.buzzOpen ? (
                <p className="who">Buzzers are open. Waiting for someone to buzz…</p>
              ) : (
                <p className="who">Everyone has had a turn.</p>
              )}
              {cur.queue.length > 0 && !cur.revealed && <p className="note">Next in line: {cur.queue.map(name).join(", ")}</p>}
              {cur.lockedOut.length > 0 && <p className="note">Already tried: {cur.lockedOut.map(name).join(", ")}</p>}
            </div>
            <div className="row wrap">
              {!cur.revealed && <button className="big sec" onClick={() => send({ t: "reveal" })}>Show answer on TV <kbd>Space</kbd></button>}
              {!cur.revealed && (cur.lockedOut.length > 0 || cur.buzzer) && <button className="big sec" onClick={() => send({ t: "reopenBuzz" })}>Reset buzzers</button>}
              <button className="big pri" onClick={() => send({ t: "close", used: true })}>Back to board <kbd>Enter</kbd></button>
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
            <section className="answertime">
              <label className="srow"><span>Time to answer after buzzing</span><AnswerTime value={state.answerSecs} onChange={(secs) => send({ t: "answerTime", secs })} /></label>
              <p className="note">Run out of time and it counts as a wrong answer: you lose the tile's points and take its sips. Anyone else who buzzed waits in line and gets their own full time next.</p>
            </section>
            <BoardPicker level={state.level} set={state.set} custom={!!state.custom} historyVersion={historyVersion} nextFor={nextUnplayed} onChange={(level, set) => send({ t: "level", level, set })} />
            <CustomSetPicker custom={state.custom} onUse={(code) => send({ t: "useSet", code })} />
            <p className="note">You can pick the level and set now. The board opens once the game starts.</p>
          </>
        ) : (
          <>
            {board ? <Board categories={board} used={state.used} onPick={(k) => send({ t: "open", k })} /> : <p className={boardFailed ? "err" : "note"}>{boardFailed ? "Couldn't load the questions. Trying again…" : "Loading the questions…"}</p>}
            <BoardPicker level={state.level} set={state.set} custom={!!state.custom} historyVersion={historyVersion} nextFor={nextUnplayed} onChange={(level, set) => send({ t: "level", level, set })} />
            <CustomSetPicker custom={state.custom} onUse={(code) => send({ t: "useSet", code })} />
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
              <HostPlayer key={p.id} p={p} index={i} give={cur && !cur.buzzer && !cur.rightBy && key ? pts : null} send={send} />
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
