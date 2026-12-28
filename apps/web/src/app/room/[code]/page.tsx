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
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  // Name prompt when opening room link directly
  if (!joinedName) {
    return (
      <div className="mx-auto max-w-sm space-y-5 pt-8">
        <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-slate-400">
            {t.roomCode}
          </p>
          <p className="mt-1 text-center font-mono text-4xl font-black tracking-[0.2em] text-white">
            {code}
          </p>
          <h1 className="mt-4 text-center text-lg font-bold text-slate-200">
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
              className="w-full rounded-2xl border border-white/15 bg-slate-950/70 px-4 py-3 text-base text-white outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/30"
            />
            <button
              type="submit"
              className="w-full rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-600 py-3.5 text-base font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110"
            >
              {t.enterAndJoin}
            </button>
          </form>

          <Link
            href="/"
            className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-white"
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
      <div className="flex items-center justify-between text-xs">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.backHome}
        </Link>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${
            status === "connected"
              ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-300"
              : status === "connecting"
                ? "border-amber-400/30 bg-amber-500/10 text-amber-300"
                : "border-rose-400/30 bg-rose-500/10 text-rose-300"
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
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            {t.errors[lastError.code] ?? lastError.message}
          </span>
          <button
            type="button"
            onClick={clearError}
            className="text-xs font-semibold text-rose-300 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}

      {!state ? (
        <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
          <p className="text-sm">{t.connecting}</p>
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
