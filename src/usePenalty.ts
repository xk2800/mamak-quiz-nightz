import { useEffect, useState } from "react";
import type { RoomState } from "../shared/protocol";

/** Shows a wrong-answer penalty for a few seconds after it happens, then hides it. */
export function usePenalty(p: RoomState["penalty"], ms = 6000) {
  const [shown, setShown] = useState<RoomState["penalty"]>(null);
  const id = p?.id ?? 0;
  useEffect(() => {
    if (!p) { setShown(null); return; }
    setShown(p);
    const t = setTimeout(() => setShown(null), ms);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return shown;
}
