"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, EyeOff, SkipForward, Timer } from "lucide-react";
import {
  TEAM_PALETTE,
  type ClientMessage,
  type PublicRoomState,
} from "@alias/shared";
import { useI18n } from "@/i18n";
import {
  playScoredSound,
  playSkipSound,
  playTickSound,
  playTurnEndSound,
} from "@/lib/sound";

interface ActiveTurnViewProps {
  state: PublicRoomState;
  clockOffsetMs: number;
  send: (msg: ClientMessage) => void;
}

export function ActiveTurnView({
  state,
  clockOffsetMs,
  send,
}: ActiveTurnViewProps) {
  const { t } = useI18n();
  const turn = state.turn;
  const [remainingMs, setRemainingMs] = useState(
    state.settings.turnDurationSec * 1000
  );
  const lastTickSecRef = useRef<number | null>(null);
  const endedSoundPlayedRef = useRef(false);

  useEffect(() => {
    endedSoundPlayedRef.current = false;
    lastTickSecRef.current = null;
  }, [turn?.startedAt]);

  useEffect(() => {
    if (!turn?.turnEndsAt) return;
    const update = () => {
      const serverNow = Date.now() + clockOffsetMs;
      const ms = Math.max(0, turn.turnEndsAt! - serverNow);
      setRemainingMs(ms);

      const sec = Math.ceil(ms / 1000);
      if (sec <= 5 && sec >= 1 && lastTickSecRef.current !== sec) {
        lastTickSecRef.current = sec;
        playTickSound();
      }
      if (ms === 0 && !endedSoundPlayedRef.current) {
        endedSoundPlayedRef.current = true;
        playTurnEndSound();
      }
    };
    update();
    const id = setInterval(update, 100);
    return () => clearInterval(id);
  }, [turn?.turnEndsAt, clockOffsetMs]);

  const isExplainer = Boolean(turn && state.youPlayerId === turn.explainerId);
  const me = state.players.find((p) => p.id === state.youPlayerId);
  const isMyTeam = Boolean(turn && me?.teamId === turn.teamId);

  const handleAction = useCallback(
    (status: "scored" | "skipped") => {
      if (!turn?.currentWord || !isExplainer || remainingMs <= 0) return;
      if (status === "scored") playScoredSound();
      else playSkipSound();
      send({ type: "word_action", wordId: turn.currentWord.id, status });
    },
    [turn?.currentWord, isExplainer, remainingMs, send]
  );

  // Keyboard shortcuts for fast desktop play
  useEffect(() => {
    if (!isExplainer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "ArrowRight" || e.code === "KeyD" || e.code === "Space") {
        e.preventDefault();
        handleAction("scored");
      } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        handleAction("skipped");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isExplainer, handleAction]);

  if (!turn) return null;

  const team = state.teams.find((tm) => tm.id === turn.teamId);
  const palette = TEAM_PALETTE[(team?.colorIndex ?? 0) % TEAM_PALETTE.length];
  const remainingSec = Math.ceil(remainingMs / 1000);
  const totalMs = Math.max(1000, state.settings.turnDurationSec * 1000);
  const progressPct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));
  const isUrgent = remainingSec <= 5;

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      {/* Timer Header */}
      <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-4 shadow-xl">
        <div className="flex items-center justify-between">
          <span className={`text-sm font-bold ${palette.textClass}`}>
            {team?.name}
          </span>
          <div
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-2xl font-black tabular-nums transition ${
              isUrgent
                ? "animate-pulse bg-rose-500/20 text-rose-400"
                : "bg-white/10 text-white"
            }`}
          >
            <Timer className="h-5 w-5" />
            {remainingSec}
          </div>
          <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
            <span className="rounded-lg bg-emerald-500/20 px-2 py-1 text-emerald-300">
              +{turn.scoredCount}
            </span>
            <span className="rounded-lg bg-rose-500/20 px-2 py-1 text-rose-300">
              {turn.skippedCount > 0 ? `−${turn.skippedCount}` : "0"}
            </span>
          </div>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-all duration-100 ${
              isUrgent ? "bg-rose-500" : palette.barClass
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Explainer view: word card + 2 huge buttons */}
      {isExplainer ? (
        <>
          <div
            key={turn.currentWord?.id ?? "empty"}
            className="animate-pop-in flex min-h-[210px] flex-col items-center justify-center rounded-3xl border border-white/15 bg-gradient-to-br from-slate-800 to-slate-900 p-8 text-center shadow-2xl"
          >
            <span className="mb-3 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-slate-300">
              {state.settings.wordLanguage}
            </span>
            <p className="break-words text-4xl font-black tracking-tight text-white sm:text-5xl">
              {turn.currentWord?.word ?? "…"}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              disabled={!turn.currentWord || remainingMs <= 0}
              onClick={() => handleAction("skipped")}
              className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-3xl border border-amber-400/40 bg-gradient-to-b from-amber-500/90 to-orange-600/90 p-5 text-slate-950 shadow-xl shadow-orange-500/20 transition hover:brightness-110 active:scale-95 disabled:opacity-50"
            >
              <SkipForward className="h-9 w-9 stroke-[2.5]" />
              <span className="text-2xl font-black tracking-tight">
                {t.skipButton}
              </span>
              <span className="rounded-full bg-black/15 px-2.5 py-0.5 text-xs font-bold">
                {state.settings.skipPenalty === -1 ? "−1" : "0"}
              </span>
            </button>

            <button
              type="button"
              disabled={!turn.currentWord || remainingMs <= 0}
              onClick={() => handleAction("scored")}
              className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-3xl border border-emerald-300/50 bg-gradient-to-b from-emerald-400 to-emerald-600 p-5 text-slate-950 shadow-xl shadow-emerald-500/25 transition hover:brightness-110 active:scale-95 disabled:opacity-50"
            >
              <Check className="h-9 w-9 stroke-[3]" />
              <span className="text-2xl font-black tracking-tight">
                {t.correctButton}
              </span>
              <span className="rounded-full bg-black/15 px-2.5 py-0.5 text-xs font-bold">
                +1
              </span>
            </button>
          </div>

          <p className="text-center text-xs text-slate-500">{t.hotkeysHint}</p>
        </>
      ) : (
        /* Guesser / Opponent view (word is hidden server-side) */
        <div
          className={`flex min-h-[260px] flex-col items-center justify-center rounded-3xl border p-8 text-center shadow-2xl ${palette.bgClass} ${palette.borderClass}`}
        >
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950/60">
            <EyeOff className="h-7 w-7 text-slate-300" />
          </div>
          <h2 className="text-2xl font-black text-white">
            {isMyTeam ? t.youGuessTitle : t.opponentTurnTitle}
          </h2>
          <p className="mt-2 max-w-sm text-sm text-slate-300">
            {isMyTeam ? t.youGuessHint : t.opponentTurnHint}
          </p>
          <div className="mt-6 flex items-center gap-4 rounded-2xl bg-slate-950/50 px-6 py-3 text-sm font-semibold text-slate-200">
            <span>{t.wordsPlayedLabel}:</span>
            <span className="text-2xl font-black tabular-nums text-white">
              {turn.words.length}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
