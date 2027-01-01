import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Board, sipText } from "../components/Board";
import { COLOURS, ConnBadge, Message, fullscreen } from "../components/common";
import { useRoom } from "../useRoom";
import { LEVEL_NAMES, tileOf } from "../../shared/questions";
import { HowTo } from "../components/HowTo";
import { usePenalty } from "../usePenalty";
import { useCountdown, useGameClock } from "../useCountdown";
import { Clock } from "../components/Clock";
import { FinalScores } from "../components/FinalScores";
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
  const { state, status, error } = useRoom({ join: { t: "join", code, role: "tv" } });
  const joinUrl = `${location.origin}/play/${code}`;
  const [qr, setQr] = useState("");

  useWakeLock();
  const penalty = usePenalty(state?.penalty ?? null);
  const secsLeft = useCountdown(state?.countdown ?? null);
  const clock = useGameClock(state?.clock ?? null);

  useEffect(() => {
    QRCode.toDataURL(joinUrl, { margin: 1, width: 360, color: { dark: "#2a160d", light: "#f4e3c3" } }).then(setQr).catch(() => setQr(""));
  }, [joinUrl]);

  if (error && !state) return <Message title="Can't show this room">{error}</Message>;
  if (!state) return <Message title="Loading the board…" />;

  const cur = state.current;
  const key = cur ? tileOf(state.level, state.set, cur.k) : null;
  const q = key?.q ?? null;
  const name = (id: string | null) => state.players.find((p) => p.id === id)?.name ?? "";

  return (
    <div className="tv">
      <header className="top">
        <span className="logo">Mamak Quiz Night</span>
        <span className="lvl">{LEVEL_NAMES[state.level]} · Set {state.set}</span>
        {state.phase === "playing" && <Clock clock={clock} />}
        {state.phase === "playing" && <span className="joincorner">Late? Join at {location.host}/play with code <b>{code}</b></span>}
        <div className="topright">
          <ConnBadge status={status} />
          {!state.hostConnected && <span className="conn">Host is offline</span>}
          <button className="hb" onClick={fullscreen}>Full screen</button>
        </div>
      </header>
      {state.phase === "lobby" ? (
        <main className="lobby">
          <section className="lobbyjoin">
            {qr && <img src={qr} alt={`QR code to join room ${code}`} />}
            <p>Scan to join, or go to</p>
            <p className="note big">{joinUrl}</p>
            <p className="bigcode">{code}</p>
          </section>
          <section className="lobbyrules">
            <HowTo />
            <p className="note big">{state.players.length === 0 ? "Waiting for players…" : `In the game: ${state.players.map((p) => p.name).join(", ")}`}</p>
            <p className="note">The game starts when the host is ready.</p>
          </section>
        </main>
      ) : state.phase === "countdown" ? (
        <main className="lobby one"><Countdown seconds={secsLeft} /></main>
      ) : state.phase === "over" ? (
        <main className="lobby one"><FinalScores players={state.players} /></main>
      ) : (
        <main className="tvmain live">
          <Board level={state.level} set={state.set} used={state.used} />
        </main>
      )}
      {state.phase !== "over" && <div className="tvscores">
        {state.players.map((p, i) => (
          <div className={`pl${cur?.buzzer === p.id ? " buzzing" : ""}`} key={p.id} style={{ "--c": COLOURS[i % COLOURS.length] } as React.CSSProperties}>
            <div className="pname">{p.name}</div>
            <div className="sc">{p.score}</div>
            <div className="sips">{sipText(p.sips)} taken</div>
          </div>
        ))}
        {state.players.length === 0 && state.phase === "playing" && <p className="note">Nobody has joined yet. Use the code at the top.</p>}
      </div>}

      {cur && q && key && (
        <section className="tvq" role="dialog" aria-modal="true">
          <div className="qtop">
            <span className="qcat">{key.cat.t}</span>
            <span className="badge">{key.points} points</span>
            <span className="badge s">{sipText(key.sips)} if wrong</span>
            <Clock clock={clock} />
          </div>
          {q[3] ? <img className="qpic" src={q[3]} alt="Picture clue: is it a real photo or AI-generated?" /> : null}
          <p className={q[3] ? "qtext small" : "qtext"}>{q[0]}</p>
          {penalty && (
            <p className="penalty" role="status">{name(penalty.playerId)}: take {sipText(penalty.sips)}!</p>
          )}
          {cur.revealed ? (
            <p className="ans">{q[1]}<small>{q[2]}</small></p>
          ) : cur.buzzer ? (
            <p className="buzzed" style={{ "--c": COLOURS[state.players.findIndex((p) => p.id === cur.buzzer) % COLOURS.length] } as React.CSSProperties}>{name(cur.buzzer)} buzzed!</p>
          ) : cur.buzzOpen ? (
            <p className="waiting">Buzzers open…</p>
          ) : null}
          {cur.lockedOut.length > 0 && !cur.revealed && <p className="note big">Already tried: {cur.lockedOut.map(name).join(", ")}</p>}
        </section>
      )}
    </div>
  );
}
