"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientMessage, PublicRoomState, ServerMessage } from "@alias/shared";
import { getRoomWsUrl } from "./api";

export type ConnectionStatus = "connecting" | "connected" | "disconnected";

function getTokenStorageKey(code: string): string {
  return `alias_session_${code}`;
}

export function useRoomSocket(code: string, playerName: string | null) {
  const [state, setState] = useState<PublicRoomState | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("disconnected");
  const [lastError, setLastError] = useState<{ code: string; message: string } | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const attemptsRef = useRef(0);
  const unmountedRef = useRef(false);

  const send = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }, []);

  const clearError = useCallback(() => setLastError(null), []);

  useEffect(() => {
    if (!code || !playerName) return;
    unmountedRef.current = false;

    const connect = () => {
      if (unmountedRef.current) return;
      setStatus("connecting");

      const ws = new WebSocket(getRoomWsUrl(code));
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmountedRef.current) {
          ws.close();
          return;
        }
        attemptsRef.current = 0;
        setStatus("connected");

        let savedToken: string | undefined;
        try {
          savedToken = window.localStorage.getItem(getTokenStorageKey(code)) ?? undefined;
        } catch {
          savedToken = undefined;
        }

        ws.send(
          JSON.stringify({
            type: "join",
            name: playerName,
            sessionToken: savedToken,
          } satisfies ClientMessage)
        );

        ws.send(JSON.stringify({ type: "ping", clientTime: Date.now() } satisfies ClientMessage));
        if (pingTimerRef.current) clearInterval(pingTimerRef.current);
        pingTimerRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({ type: "ping", clientTime: Date.now() } satisfies ClientMessage)
            );
          }
        }, 15_000);
      };

      ws.onmessage = (event) => {
        if (typeof event.data !== "string") return;
        let msg: ServerMessage;
        try {
          msg = JSON.parse(event.data) as ServerMessage;
        } catch {
          return;
        }

        if (msg.type === "session_assigned") {
          try {
            window.localStorage.setItem(getTokenStorageKey(code), msg.sessionToken);
          } catch {
            // ignore
          }
        } else if (msg.type === "room_state") {
          setState(msg.state);
          setClockOffsetMs(msg.serverNow - Date.now());
        } else if (msg.type === "pong") {
          const rtt = Date.now() - msg.clientTime;
          const estimatedServerNow = msg.serverNow + rtt / 2;
          setClockOffsetMs(estimatedServerNow - Date.now());
        } else if (msg.type === "error") {
          setLastError({ code: msg.code, message: msg.message });
        }
      };

      ws.onclose = (ev) => {
        if (pingTimerRef.current) {
          clearInterval(pingTimerRef.current);
          pingTimerRef.current = null;
        }
        setStatus("disconnected");
        // Do not auto-reconnect if explicitly kicked
        if (ev.code === 4001 || unmountedRef.current) return;
        const delay = Math.min(8000, 600 * 2 ** attemptsRef.current);
        attemptsRef.current += 1;
        reconnectTimerRef.current = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        // onclose will schedule reconnect
      };
    };

    connect();

    return () => {
      unmountedRef.current = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (pingTimerRef.current) clearInterval(pingTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [code, playerName]);

  return {
    state,
    status,
    lastError,
    clearError,
    clockOffsetMs,
    send,
  };
}
