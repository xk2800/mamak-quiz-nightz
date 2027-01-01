import { useEffect } from "react";

const FOCUSABLE = "button:not([disabled]), input:not([disabled]), a[href]";

/**
 * Lets a TV remote's arrow keys move between buttons and fields on simple pages.
 * Up and down always move focus. Left and right move focus too, except inside a
 * text field where the cursor isn't at the edge.
 */
export function useArrowFocus(enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
      const t = e.target as HTMLElement;
      if (t instanceof HTMLInputElement && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        const atStart = t.selectionStart === 0 && t.selectionEnd === 0;
        const atEnd = t.selectionStart === t.value.length;
        if ((e.key === "ArrowLeft" && !atStart) || (e.key === "ArrowRight" && !atEnd)) return;
      }
      const items = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const i = items.indexOf(document.activeElement as HTMLElement);
      const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
      const next = items[i < 0 ? 0 : (i + step + items.length) % items.length];
      e.preventDefault();
      next.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [enabled]);
}
