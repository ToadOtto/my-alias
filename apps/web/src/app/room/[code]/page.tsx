"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Loader2, Wifi, WifiOff } from "lucide-react";
import {
  MAX_NAME_LENGTH,
  normalizeRoomCode,
  sanitizeDisplayName,
} from "@alias/shared";
import { useI18n } from "@/i18n";
import { useRoomSocket } from "@/lib/useRoomSocket";
import { LobbyView } from "@/components/LobbyView";
import { ReadyTurnView } from "@/components/ReadyTurnView";
import { ActiveTurnView } from "@/components/ActiveTurnView";
import { ReviewTurnView } from "@/components/ReviewTurnView";
import { VictoryView } from "@/components/VictoryView";

const NAME_STORAGE_KEY = "alias_player_name";

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const code = normalizeRoomCode(String(params?.code ?? ""));
  const { t } = useI18n();

  const [nameInput, setNameInput] = useState("");
  const [joinedName, setJoinedName] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(NAME_STORAGE_KEY);
      if (saved) {
        setNameInput(saved);
        // Auto-join if returning player already has a session token for this room
        const hasSession = window.localStorage.getItem(`alias_session_${code}`);
        if (hasSession) {
          setJoinedName(saved);
        }
      }
    } catch {
      // ignore
    }
    setHydrated(true);
  }, [code]);

  const { state, status, lastError, clearError, clockOffsetMs, send } =
    useRoomSocket(code, joinedName);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeDisplayName(nameInput, MAX_NAME_LENGTH);
    if (!clean) return;
    try {
      window.localStorage.setItem(NAME_STORAGE_KEY, clean);
    } catch {
      // ignore
    }
    setJoinedName(clean);
  };

  if (!hydrated) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-300" />
      </div>
    );
  }

  // Name prompt when opening room link directly
  if (!joinedName) {
    return (
      <div className="mx-auto max-w-sm space-y-5 pt-8">
        <div className="rounded-3xl border border-white/[0.12] bg-[#0d0d0f]/90 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.8)] backdrop-blur-md">
          <p className="text-center text-xs font-normal uppercase tracking-[0.2em] text-zinc-400">
            {t.roomCode}
          </p>
          <p className="mt-1 text-center text-5xl font-normal tracking-[0.22em] text-zinc-50">
            {code}
          </p>
          <h1 className="mt-4 text-center text-xl font-normal text-zinc-200">
            {t.joinRoomTitle}
          </h1>

          <form onSubmit={handleJoinSubmit} className="mt-4 space-y-3">
            <input
              type="text"
              autoFocus
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={MAX_NAME_LENGTH}
              placeholder={t.namePlaceholder}
              className="w-full rounded-2xl border border-white/15 bg-[#070708]/90 px-4 py-3 text-lg text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-white/60 focus:ring-2 focus:ring-white/15"
            />
            <button
              type="submit"
              className="w-full rounded-2xl bg-zinc-100 py-3.5 text-lg font-normal text-zinc-950 transition hover:bg-white"
            >
              {t.enterAndJoin}
            </button>
          </form>

          <Link
            href="/"
            className="mt-4 flex items-center justify-center gap-1.5 text-sm text-zinc-400 transition hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.backHome}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Status & Error bar */}
      <div className="flex items-center justify-between text-sm">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-zinc-400 transition hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.backHome}
        </Link>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-normal tracking-wide ${
            status === "connected"
              ? "border-white/25 bg-white/[0.08] text-zinc-100"
              : status === "connecting"
                ? "border-white/15 bg-white/[0.04] text-zinc-300"
                : "border-white/10 bg-black/50 text-zinc-500"
          }`}
        >
          {status === "connected" ? (
            <Wifi className="h-3.5 w-3.5" />
          ) : (
            <WifiOff className="h-3.5 w-3.5" />
          )}
          {status === "connected"
            ? t.connected
            : status === "connecting"
              ? t.connecting
              : t.disconnected}
        </span>
      </div>

      {lastError && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/25 bg-white/[0.07] px-4 py-2.5 text-sm text-zinc-100 backdrop-blur-md">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-zinc-200" />
            {t.errors[lastError.code] ?? lastError.message}
          </span>
          <button
            type="button"
            onClick={clearError}
            className="text-xs font-normal text-zinc-400 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}

      {!state ? (
        <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3 text-zinc-400">
          <Loader2 className="h-8 w-8 animate-spin text-zinc-300" />
          <p className="text-base">{t.connecting}</p>
        </div>
      ) : state.phase === "lobby" ? (
        <LobbyView state={state} send={send} />
      ) : state.phase === "ready" ? (
        <ReadyTurnView state={state} send={send} />
      ) : state.phase === "playing" ? (
        <ActiveTurnView state={state} clockOffsetMs={clockOffsetMs} send={send} />
      ) : state.phase === "review" ? (
        <ReviewTurnView state={state} send={send} />
      ) : (
        <VictoryView state={state} send={send} />
      )}
    </div>
  );
}
