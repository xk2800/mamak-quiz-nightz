import { useCallback, useEffect, useRef, useState } from "react";
import { boardLabel, useBoard } from "../customSets";
import { TurnClock } from "../components/TurnClock";
import { useLinger } from "../useLinger";
import { useFlip } from "../useFlip";
import { ScoreToasts } from "../components/ScoreToasts";
import QRCode from "qrcode";
import { Board, sipText } from "../components/Board";
import { COLOURS, ConnBadge, Message, fullscreen } from "../components/common";
import { useRoom } from "../useRoom";
import { tileIn } from "../../shared/questions";
import { HowTo } from "../components/HowTo";
import { usePenalty } from "../usePenalty";
import { useCountdown, useGameClock } from "../useCountdown";
import { Clock } from "../components/Clock";
import { FinalScores, ranked, winners } from "../components/FinalScores";
import { audioReady, onAudioState, playSound, unlockAudio } from "../sound";
import { soundEvents } from "../soundEvents";
import { store } from "../storage";
import type { ClientMsg, RoomState } from "../../shared/protocol";

const MUTE_KEY = "mq-tv-muted";

/** Plays the TV's sounds as the game changes. Needs one tap or key press first. */
function useTvSound(state: RoomState | null, clock: { ms: number; paused: boolean } | null, send: (m: ClientMsg) => void) {
  const [enabled, setEnabled] = useState(false);
  const [muted, setMuted] = useState(() => store.get(MUTE_KEY) === "1");
  const [testShown, setTestShown] = useState(false);
  const prev = useRef<RoomState | null>(null);
  const prevMs = useRef<number | null>(null);
  const live = enabled && !muted && !!state?.sound.on;
  const volume = state?.sound.volume ?? 0.7;

  useEffect(() => {
    if (!state) return;
    if (live) for (const e of soundEvents(prev.current, state)) playSound(e, volume);
    if (prev.current && state.sound.test > prev.current.sound.test) {
      if (live) playSound({ kind: "test" }, volume);
      setTestShown(true); // show it on screen too, so the host knows it arrived even if it's quiet
    }
    prev.current = state;
  }, [state, live, volume]);

  useEffect(() => {
    const ms = clock && state?.phase === "playing" && !clock.paused ? clock.ms : null;
    if (live && ms !== null && prevMs.current !== null && prevMs.current > 60_000 && ms <= 60_000 && ms > 0) playSound({ kind: "warn" }, volume);
    prevMs.current = ms;
  }, [clock, state?.phase, live, volume]);

  const enable = async () => {
    const ok = await unlockAudio();
    setEnabled(ok);
    if (ok) { setMuted(false); store.set(MUTE_KEY, "0"); } // pressing Enable means they want sound
  };

  // Any press on the TV (a remote key, a click or a tap) turns sound on, so nobody
  // has to find the button. Browsers only allow audio after such a press.
  useEffect(() => {
    if (enabled) return;
    const h = () => { void unlockAudio().then((ok) => { if (ok) setEnabled(true); }); };
    window.addEventListener("keydown", h);
    window.addEventListener("pointerdown", h);
    return () => { window.removeEventListener("keydown", h); window.removeEventListener("pointerdown", h); };
  }, [enabled]);

  // If the TV browser suspends audio on its own, show the Enable button again.
  useEffect(() => (enabled ? onAudioState((running) => setEnabled(running || audioReady())) : undefined), [enabled]);

  // Let the host laptop know whether this TV can make sound.
  const ready = enabled && !muted;
  useEffect(() => { if (state) send({ t: "tvAudio", ready }); }, [ready, !!state]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleMute = () => setMuted((m) => { store.set(MUTE_KEY, m ? "0" : "1"); return !m; });
  useEffect(() => {
    if (!testShown) return;
    const t = setTimeout(() => setTestShown(false), 4000);
    return () => clearTimeout(t);
  }, [testShown, state?.sound.test]);

  const tick = useCallback(() => { if (live) playSound({ kind: "tick" }, volume); }, [live, volume]);
  return { enabled, muted, enable, toggleMute, hostOff: !!state && !state.sound.on, testShown, live, tick };
}
import { Countdown } from "../components/Countdown";

/** Ask the browser to keep the TV screen on, and ask again when the tab comes back. */
function useWakeLock() {
  useEffect(() => {
    let lock: { release(): Promise<void> } | null = null;
    const get = async () => {
      try {
        const wl = (navigator as Navigator & { wakeLock?: { request(t: "screen"): Promise<{ release(): Promise<void> }> } }).wakeLock;
        if (wl && document.visibilityState === "visible") lock = await wl.request("screen");
      } catch { /* not supported or refused; the TV's own sleep setting applies */ }
    };
    get();
    const onVis = () => { if (document.visibilityState === "visible") get(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); lock?.release().catch(() => {}); };
  }, []);
}

export function Tv({ code }: { code: string }) {
  const { state, status, error, send } = useRoom({ join: { t: "join", code, role: "tv" } });
  const joinUrl = `${location.origin}/play/${code}`;
  const [qr, setQr] = useState("");

  useWakeLock();
  const penalty = usePenalty(state?.penalty ?? null);
  const secsLeft = useCountdown(state?.countdown ?? null);
  const clock = useGameClock(state?.clock ?? null);
  const sound = useTvSound(state, clock, send);
  const order = state ? ranked(state.players).map((p) => p.id).join(",") : "";
  const scoresRef = useFlip<HTMLDivElement>(order);
  // The open question, kept for a moment after it closes so it can slide away.
  const overlay = useLinger(state?.current ?? null);
  const { board, failed: boardFailed } = useBoard(state);

  useEffect(() => {
    QRCode.toDataURL(joinUrl, { margin: 1, width: 360, color: { dark: "#2a160d", light: "#f4e3c3" } }).then(setQr).catch(() => setQr(""));
  }, [joinUrl]);

  const soundButton = sound.enabled
    ? <button className="hb" onClick={sound.toggleMute} aria-pressed={!sound.muted}>{sound.hostOff ? "Sound off (host)" : sound.muted ? "Sound off" : "Sound on"}</button>
    : <button className="hb pri" onClick={sound.enable}>Enable sound</button>;

  if (error && !state) return <Message title="Can't show this room">{error}</Message>;
  if (!state) return <Message title="Loading the board…" />;

  const cur = state.current;
  const oc = overlay.shown;
  const okey = oc ? tileIn(board, oc.k) : null;
  const oq = okey?.q ?? null;
  const name = (id: string | null) => state.players.find((p) => p.id === id)?.name ?? "";
  const top = winners(state.players);
  const leaders = new Set(top.length > 0 && top[0].score > 0 ? top.map((p) => p.id) : []);

  return (
    <div className="tv">
      <ScoreToasts state={state} big />
      <header className="top">
        <span className="logo">Mamak Quiz Night</span>
        <span className="lvl">{boardLabel(state)}</span>
        {state.phase === "playing" && <Clock clock={clock} />}
        {state.phase === "playing" && <span className="joincorner">Late? Join at {location.host}/play with code <b>{code}</b></span>}
        <div className="topright">
          <ConnBadge status={status} />
          {!state.hostConnected && <span className="conn">Host is offline</span>}
          {state.phase !== "lobby" && soundButton}
          <button className="hb" onClick={fullscreen}>Full screen</button>
        </div>
      </header>
      {state.phase === "lobby" ? (
        <main className="lobby enter" key="lobby">
          <section className="lobbyjoin">
            {qr && <img src={qr} alt={`QR code to join room ${code}`} />}
            <p>Scan to join, or go to</p>
            <p className="note big">{joinUrl}</p>
            <p className="bigcode">{code}</p>
          </section>
          <section className="lobbyrules">
            {!sound.enabled && (
              <button className="big pri soundbtn" onClick={sound.enable} autoFocus>Enable sound on this TV (or press any button)</button>
            )}
            <HowTo />
            {state.players.length === 0 ? (
              <p className="note big">Waiting for players…</p>
            ) : (
              <>
                <p className="note big">{state.players.length === 1 ? "1 player is in" : `${state.players.length} players are in`}</p>
                <ul className="joined">
                  {state.players.map((p, i) => (
                    <li key={p.id} style={{ "--c": COLOURS[i % COLOURS.length] } as React.CSSProperties}>{p.name}</li>
                  ))}
                </ul>
              </>
            )}
            <p className="note">The game starts when the host is ready.</p>
          </section>
        </main>
      ) : state.phase === "countdown" ? (
        <main className="lobby one enter" key="countdown"><Countdown seconds={secsLeft} /></main>
      ) : state.phase === "over" ? (
        <main className="lobby one enter" key="over"><FinalScores players={state.players} /></main>
      ) : (
        <main className="tvmain live enter" key="playing">
          {board
            ? <Board key={state.custom ? `c-${state.custom.code}-${state.custom.rev}` : `${state.level}-${state.set}`} categories={board} used={state.used} animate />
            : <p className="note big">{boardFailed ? "Couldn't load the questions. Trying again…" : "Loading the questions…"}</p>}
        </main>
      )}
      {state.phase !== "over" && <div className="tvscores" ref={scoresRef}>
        {ranked(state.players).map((p) => (
          <div className={`pl${cur?.buzzer === p.id ? " buzzing" : ""}${leaders.has(p.id) ? " lead" : ""}`} key={p.id} data-id={p.id} style={{ "--c": p.colour } as React.CSSProperties}>
            <div className="pname">{p.name}</div>
            {leaders.has(p.id) && <div className="leadtag">Leading</div>}
            <div className="sc">{p.score}</div>
            <div className="sips">{sipText(p.sips)} taken</div>
          </div>
        ))}
        {state.players.length === 0 && state.phase === "playing" && <p className="note">Nobody has joined yet. Use the code at the top.</p>}
      </div>}

      {sound.testShown && (
        <div className="testbanner" role="status">
          {sound.live
            ? "Test sound: you should hear a chime now."
            : sound.hostOff ? "Test sound: TV sound is switched off on the host laptop."
            : sound.muted ? "Test sound: this screen is muted. Press Sound off to turn it on."
            : "Test sound: sound isn't on here yet. Press any button or tap the screen, then test again."}
        </div>
      )}
      {oc && oq && okey && (
        <section className={`tvq${overlay.leaving ? " leaving" : ""}`} role="dialog" aria-modal="true" key={oc.k}>
          <div className="qtop">
            <span className="qcat">{okey.cat.t}</span>
            <span className="badge">{okey.points} points</span>
            <span className="badge s">{sipText(okey.sips)} if wrong</span>
            <Clock clock={clock} />
            {soundButton}
          </div>
          {oq[3] ? <img className="qpic" src={oq[3]} alt="Picture clue: is it a real photo or AI-generated?" /> : null}
          <p className={oq[3] ? "qtext small" : "qtext"}>{oq[0]}</p>
          {penalty && (
            <p className="penalty" role="status">{penalty.timedOut ? `${name(penalty.playerId)} ran out of time: take ${sipText(penalty.sips)}!` : `${name(penalty.playerId)}: take ${sipText(penalty.sips)}!`}</p>
          )}
          {oc.revealed ? (
            <p className="ans">{oq[1]}<small>{oq[2]}</small></p>
          ) : oc.buzzer ? (
            <div className="buzzwrap-tv">
              <p className="buzzed" style={{ "--c": COLOURS[state.players.findIndex((p) => p.id === oc.buzzer) % COLOURS.length] } as React.CSSProperties}>{name(oc.buzzer)} buzzed!</p>
              {state.turn?.playerId === oc.buzzer && <TurnClock turn={state.turn} big onSecond={sound.tick} />}
              {oc.queue.length > 0 && <p className="note big">Next in line: {oc.queue.map(name).join(", ")}</p>}
            </div>
          ) : oc.buzzOpen ? (
            <p className="waiting">Buzzers open…</p>
          ) : null}
          {oc.lockedOut.length > 0 && !oc.revealed && <p className="note big">Already tried: {oc.lockedOut.map(name).join(", ")}</p>}
        </section>
      )}
    </div>
  );
}
