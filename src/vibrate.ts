import { store } from "./storage";
import { PATTERNS, type Vibe } from "./vibeEvents";

const KEY = "mq-vibrate";

/** Android browsers can vibrate; iPhone Safari can't, so everything here quietly does nothing there. */
export const canVibrate = () => typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

/**
 * iPhone Safari (iOS 17.4 and later) has no vibration API, but it gives a small
 * haptic tick when someone taps a native switch (<input type="checkbox" switch>).
 * So on iPhones we lay an invisible switch over the Buzz button: the player's own
 * tap toggles it, which gives the tick. It only works for their own taps, so the
 * buzz tap is the one thing that gets feedback there. Apple has changed this
 * behaviour between iOS versions, so it may do nothing on some phones.
 */
export function tickSupported(env: { hasVibrate: boolean; hasSwitch: boolean; touch: boolean }) {
  return !env.hasVibrate && env.hasSwitch && env.touch;
}
export const canTick = () =>
  typeof window !== "undefined" && tickSupported({
    hasVibrate: canVibrate(),
    hasSwitch: typeof HTMLInputElement !== "undefined" && "switch" in HTMLInputElement.prototype,
    touch: (navigator.maxTouchPoints ?? 0) > 0,
  });

export const vibrationOn = () => store.get(KEY) !== "0";
export const setVibrationOn = (on: boolean) => store.set(KEY, on ? "1" : "0");

export function vibrate(v: Vibe) {
  if (!canVibrate() || !vibrationOn()) return;
  try { navigator.vibrate(PATTERNS[v]); } catch { /* not allowed right now */ }
}
