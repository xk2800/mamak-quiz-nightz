import { useLayoutEffect, useRef } from "react";

/**
 * Slides children to their new places when their order changes, so a
 * reordered scoreboard moves instead of jumping. Each child needs a data-id.
 */
export function useFlip<T extends HTMLElement>(order: string) {
  const ref = useRef<T>(null);
  const last = useRef(new Map<string, DOMRect>());
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const next = new Map<string, DOMRect>();
    for (const el of Array.from(box.children) as HTMLElement[]) {
      const id = el.dataset.id;
      if (!id) continue;
      const now = el.getBoundingClientRect();
      next.set(id, now);
      const before = last.current.get(id);
      if (!before || reduce) continue;
      const dx = before.left - now.left, dy = before.top - now.top;
      if (dx === 0 && dy === 0) continue;
      el.style.transition = "none";
      el.style.transform = `translate(${dx}px, ${dy}px)`;
      void el.offsetWidth; // start from the old place
      el.style.transition = "transform .6s cubic-bezier(.2,.8,.2,1)";
      el.style.transform = "";
    }
    last.current = next;
  }, [order]);
  return ref;
}
