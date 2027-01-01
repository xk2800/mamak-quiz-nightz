import { useEffect, useRef, useState } from "react";

/**
 * Keeps showing the last non-null value for a moment after it goes away,
 * so a closing panel can play its exit animation. leaving is true during that moment.
 */
export function useLinger<T>(value: T | null, ms = 350): { shown: T | null; leaving: boolean } {
  const [shown, setShown] = useState<T | null>(value);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    clearTimeout(timer.current);
    if (value !== null) { setShown(value); setLeaving(false); return; }
    if (shown === null) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setShown(null); return; }
    setLeaving(true);
    timer.current = setTimeout(() => { setShown(null); setLeaving(false); }, ms);
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return { shown, leaving };
}
