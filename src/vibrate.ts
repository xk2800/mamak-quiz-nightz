import { store } from "./storage";
import { PATTERNS, type Vibe } from "./vibeEvents";

const KEY = "mq-vibrate";

/** Android browsers can vibrate; iPhone Safari can't, so everything here quietly does nothing there. */
export const canVibrate = () => typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

export const vibrationOn = () => store.get(KEY) !== "0";
export const setVibrationOn = (on: boolean) => store.set(KEY, on ? "1" : "0");

export function vibrate(v: Vibe) {
  if (!canVibrate() || !vibrationOn()) return;
  try { navigator.vibrate(PATTERNS[v]); } catch { /* not allowed right now */ }
}
