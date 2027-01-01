// Every sound in the game is made here with the Web Audio API: simple tones,
// no recorded or borrowed sound effects. Browsers only allow audio after a tap
// or key press on the page, so the TV asks for one with an "Enable sound" button.

import type { SoundEvent } from "./soundEvents";

let ctx: AudioContext | null = null;

/**
 * On iPhones and iPads, web page sound counts as "ambient" by default, so the
 * silent switch or Silent Mode mutes it. Asking for the "playback" audio session
 * (Safari 16.4 and later) makes the game sound like a video does, even in Silent Mode.
 */
function preferPlayback() {
  const s = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (s && s.type !== "playback") {
    try { s.type = "playback"; } catch { /* not allowed here */ }
  }
}

function audio(): AudioContext | null {
  preferPlayback();
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

// A moment of silence as a WAV file. Some TV browsers only allow Web Audio once an
// ordinary <audio> element has played during a key press, and on older iPads playing
// one also moves the page's sound out of the Silent Mode ("ambient") category.
const SILENCE = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAACAgICA";

/** Call from a tap or key press. Returns true once the browser lets us play. */
export async function unlockAudio(): Promise<boolean> {
  const c = audio();
  if (!c) return false;
  try {
    const el = new Audio(SILENCE);
    el.volume = 0;
    void el.play().catch(() => {});
  } catch { /* no <audio> support */ }
  try { await c.resume(); } catch { /* still locked */ }
  if (c.state === "running") tone(c, 0, 880, 0.12, "sine", 0.3); // a short blip so people hear it worked
  return c.state === "running";
}

export const audioReady = () => ctx?.state === "running";

/** Tell `fn` whenever the browser suspends or resumes our audio (some TVs do this on their own). */
export function onAudioState(fn: (running: boolean) => void): () => void {
  const c = ctx;
  if (!c) return () => {};
  const h = () => fn(c.state === "running");
  c.addEventListener("statechange", h);
  return () => c.removeEventListener("statechange", h);
}

/** One note with a quick attack and fade, so it never clicks. */
function tone(c: AudioContext, at: number, freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number) {
  const t = c.currentTime + at;
  const osc = c.createOscillator(), gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

// Each player gets their own buzz pitch, stepping up a pentatonic scale.
const BUZZ_STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];

export function playSound(e: SoundEvent | { kind: "warn" } | { kind: "test" } | { kind: "tick" }, volume = 0.7) {
  const c = ctx;
  if (!c || volume <= 0) return;
  if (c.state !== "running") {
    // A TV may have suspended audio after a while; try to wake it, then play.
    c.resume().then(() => { if (c.state === "running") playSound(e, volume); }).catch(() => {});
    return;
  }
  const v = Math.min(1, volume) * 0.5;
  switch (e.kind) {
    case "buzz": {
      const f = 330 * 2 ** (BUZZ_STEPS[e.player % BUZZ_STEPS.length] / 12);
      tone(c, 0, f, 0.12, "square", v * 0.8);
      tone(c, 0.12, f * 1.5, 0.22, "square", v * 0.8);
      break;
    }
    case "right":
      [523, 659, 784, 1047].forEach((f, i) => tone(c, i * 0.09, f, 0.25, "triangle", v));
      break;
    case "test":
      [659, 880, 659, 880].forEach((f, i) => tone(c, i * 0.18, f, 0.16, "square", v * 0.8));
      break;
    case "wrong":
      tone(c, 0, 220, 0.5, "sawtooth", v * 0.7, 110);
      break;
    case "warn":
      tone(c, 0, 988, 0.15, "sine", v);
      tone(c, 0.25, 988, 0.15, "sine", v);
      break;
    case "tick":
      tone(c, 0, 1320, 0.06, "square", v * 0.5);
      break;
    case "start":
      [392, 523, 659].forEach((f, i) => tone(c, i * 0.12, f, 0.3, "triangle", v));
      break;
    case "timeUp":
      [523, 415, 330, 262].forEach((f, i) => tone(c, i * 0.22, f, 0.45, "triangle", v));
      tone(c, 0.9, 131, 1.2, "sine", v);
      break;
  }
}
