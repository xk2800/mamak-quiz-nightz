import { useLayoutEffect, useRef } from "react";

function visibleRects(box: HTMLElement | null) {
  const out = new Map<string, DOMRect>();
  if (!box) return out;
  for (const el of Array.from(box.children) as HTMLElement[]) {
    if (el.dataset.id) out.set(el.dataset.id, el.getBoundingClientRect());
  }
  return out;
}

/**
 * Slides children to their new places when their order changes, so a
 * reordered scoreboard moves instead of jumping. Each child needs a data-id.
 *
 * Where each card is on screen is read during the render that changes the
 * order, before React moves anything. That is where the card really is at
 * that moment, even mid-slide or after the screen was resized.
 */
export function useFlip<T extends HTMLElement>(order: string) {
  const ref = useRef<T>(null);
  const lastOrder = useRef(order);
  const before = useRef(new Map<string, DOMRect>());
  if (order !== lastOrder.current) {
    before.current = visibleRects(ref.current);
    lastOrder.current = order;
  }
  useLayoutEffect(() => {
    const box = ref.current;
    const from = before.current;
    before.current = new Map();
    if (!box || from.size === 0) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    for (const el of Array.from(box.children) as HTMLElement[]) {
      const id = el.dataset.id;
      const start = id ? from.get(id) : undefined;
      if (!start) continue;
      el.style.transition = "none";
      el.style.transform = ""; // measure the settled place, without any slide still running
      const end = el.getBoundingClientRect();
      const dx = start.left - end.left, dy = start.top - end.top;
      if (dx === 0 && dy === 0) continue;
      el.style.transform = `translate(${dx}px, ${dy}px)`;
      void el.offsetWidth; // start from where it was
      el.style.transition = "transform .6s cubic-bezier(.2,.8,.2,1)";
      el.style.transform = "";
    }
  }, [order]);
  return ref;
}
