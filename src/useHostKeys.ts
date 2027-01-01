import { useEffect, useRef } from "react";

/** Keyboard shortcuts for the host laptop. Ignored while typing in a box. */
export function useHostKeys(handlers: Record<string, () => void>) {
  const ref = useRef(handlers);
  ref.current = handlers;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      // Space and Enter on a focused button should press that button, not a shortcut.
      if ((e.key === " " || e.key === "Enter") && (t?.tagName === "BUTTON" || t?.tagName === "A")) return;
      const k = e.key === " " ? "Space" : e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const h = ref.current[k];
      if (h) { e.preventDefault(); h(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
