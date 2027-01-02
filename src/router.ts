import { useEffect, useState } from "react";

export type Route =
  | { view: "home" }
  | { view: "tvjoin" }
  | { view: "make"; code?: string }
  | { view: "host" | "tv" | "play"; code: string };

export function parseRoute(path: string): Route {
  if (/^\/tv\/?$/.test(path)) return { view: "tvjoin" };
  const mk = path.match(/^\/make(?:\/([A-Za-z]{6}))?\/?$/);
  if (mk) return mk[1] ? { view: "make", code: mk[1].toUpperCase() } : { view: "make" };
  const m = path.match(/^\/(host|tv|play)\/([A-Za-z]{4})\/?$/);
  return m ? { view: m[1] as "host" | "tv" | "play", code: m[2].toUpperCase() } : { view: "home" };
}

export function navigate(path: string) {
  history.pushState(null, "", path);
  dispatchEvent(new PopStateEvent("popstate"));
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseRoute(location.pathname));
  useEffect(() => {
    const on = () => setRoute(parseRoute(location.pathname));
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  }, []);
  return route;
}
