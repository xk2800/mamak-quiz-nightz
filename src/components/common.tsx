import type { ReactNode } from "react";
import type { Status } from "../useRoom";

export const COLOURS = ["#ffc93c", "#5ec8e5", "#ff7a59", "#8fd16a", "#c99bff", "#ff9ac4", "#f4e3c3", "#4fd1b0", "#f7a440", "#9bb8ff", "#e3e36a", "#ff6b8a"];

export function ConnBadge({ status }: { status: Status }) {
  if (status === "online") return null;
  return <span className="conn">{status === "connecting" ? "Connecting…" : "Reconnecting…"}</span>;
}

export function Shell({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <>
      <header className="top">
        <a className="logo" href="/">Mamak Quiz Night</a>
        <div className="topright">{right}</div>
      </header>
      {children}
    </>
  );
}

export function Message({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main className="msg">
      <h2>{title}</h2>
      {children}
    </main>
  );
}

export function fullscreen() {
  try {
    const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    p?.catch(() => {});
  } catch { /* not allowed here */ }
}
