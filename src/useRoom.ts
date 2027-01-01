import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientMsg, RoomState, ServerMsg } from "../shared/protocol";

export type Status = "connecting" | "online" | "offline";

interface Options {
  /** Message to send on every (re)connect, or null to wait. */
  join: ClientMsg | null;
  onMessage?: (msg: ServerMsg) => void;
}

export function wsUrl() {
  return `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`;
}

/** Keeps one WebSocket open, reconnecting with backoff, and tracks the room state. */
export function useRoom({ join, onMessage }: Options) {
  const [state, setState] = useState<RoomState | null>(null);
  const [status, setStatus] = useState<Status>("connecting");
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const joinRef = useRef(join);
  const onMsgRef = useRef(onMessage);
  joinRef.current = join;
  onMsgRef.current = onMessage;
  // Reconnect only when the room or role changes; a new token is picked up on the next reconnect.
  const joinKey = join && join.t === "join" ? `${join.code}|${join.role}` : join ? join.t : "";

  useEffect(() => {
    if (!joinRef.current) return;
    let stopped = false, tries = 0, timer: ReturnType<typeof setTimeout> | undefined;

    const connect = () => {
      setStatus("connecting");
      const ws = new WebSocket(wsUrl());
      wsRef.current = ws;
      ws.onopen = () => {
        tries = 0;
        setStatus("online");
        if (joinRef.current) ws.send(JSON.stringify(joinRef.current));
      };
      ws.onmessage = (e) => {
        let msg: ServerMsg;
        try { msg = JSON.parse(e.data); } catch { return; }
        if (msg.t === "state") { setState(msg.state); setError(null); }
        if (msg.t === "error") setError(msg.message);
        onMsgRef.current?.(msg);
      };
      ws.onclose = () => {
        if (wsRef.current === ws) wsRef.current = null;
        if (stopped) return;
        setStatus("offline");
        timer = setTimeout(connect, Math.min(8000, 500 * 2 ** tries++));
      };
    };
    connect();
    const onVisible = () => {
      if (document.visibilityState === "visible" && !wsRef.current) { clearTimeout(timer); connect(); }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      wsRef.current?.close();
    };
  }, [joinKey]);

  const send = useCallback((msg: ClientMsg) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  }, []);

  return { state, status, error, send };
}
