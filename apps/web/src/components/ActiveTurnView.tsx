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
    <div className="mx-auto flex max-w-md flex-col gap-3">
      {/* Timer Header */}
      <div className="rounded-2xl border border-white/[0.12] bg-[#0d0d0f]/90 px-4 py-3 shadow-[0_18px_60px_rgba(0,0,0,0.75)] backdrop-blur-md">
        <div className="flex items-center justify-between">
          <span className={`text-base font-normal ${palette.textClass}`}>
            {team?.name}
          </span>
          <div
            className={`flex items-center gap-1.5 rounded-full px-3 py-0.5 text-2xl font-normal tabular-nums transition ${
              isUrgent
                ? "animate-pulse bg-zinc-100 text-zinc-950"
                : "border border-white/15 bg-white/[0.06] text-white"
            }`}
          >
            <Timer className="h-4 w-4" />
            {remainingSec}
          </div>
          <div className="flex items-center gap-1.5 text-xs font-normal tabular-nums">
            <span className="rounded-lg bg-white/15 px-2 py-0.5 text-zinc-50">
              +{turn.scoredCount}
            </span>
            <span className="rounded-lg border border-white/10 bg-white/[0.05] px-2 py-0.5 text-zinc-400">
              {turn.skippedCount > 0 ? `−${turn.skippedCount}` : "0"}
            </span>
          </div>
        </div>
        <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-all duration-100 ${
              isUrgent ? "bg-white" : palette.barClass
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Explainer view: word card + 2 compact buttons */}
      {isExplainer ? (
        <>
          <div
            key={turn.currentWord?.id ?? "empty"}
            className="animate-pop-in flex min-h-[150px] flex-col items-center justify-center rounded-2xl border border-white/20 bg-[#0b0b0d]/95 px-6 py-5 text-center shadow-[0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-md sm:min-h-[168px]"
          >
            <span className="mb-2 rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-normal uppercase tracking-[0.2em] text-zinc-400">
              {state.settings.wordLanguage}
            </span>
            <p className="break-words text-4xl font-normal tracking-tight text-white sm:text-5xl">
              {turn.currentWord?.word ?? "…"}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={!turn.currentWord || remainingMs <= 0}
              onClick={() => handleAction("skipped")}
              className="flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-2xl border border-white/25 bg-[#121215]/95 px-4 py-3 text-zinc-200 shadow-xl shadow-black/50 backdrop-blur-md transition hover:border-white/45 hover:bg-white/[0.08] active:scale-95 disabled:opacity-40 sm:min-h-[96px]"
            >
              <SkipForward className="h-6 w-6 stroke-[1.75]" />
              <span className="text-2xl font-normal tracking-wide">
                {t.skipButton}
              </span>
              <span className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0 text-[11px] font-normal text-zinc-300">
                {state.settings.skipPenalty === -1 ? "−1" : "0"}
              </span>
            </button>

            <button
              type="button"
              disabled={!turn.currentWord || remainingMs <= 0}
              onClick={() => handleAction("scored")}
              className="flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-2xl border border-white bg-zinc-100 px-4 py-3 text-zinc-950 shadow-xl shadow-black/50 transition hover:bg-white active:scale-95 disabled:opacity-40 sm:min-h-[96px]"
            >
              <Check className="h-6 w-6 stroke-[2.25]" />
              <span className="text-2xl font-normal tracking-wide">
                {t.correctButton}
              </span>
              <span className="rounded-full bg-black/10 px-2 py-0 text-[11px] font-normal text-zinc-900">
                +1
              </span>
            </button>
          </div>

          <p className="text-center text-xs text-zinc-500">{t.hotkeysHint}</p>
        </>
      ) : (
        /* Guesser / Opponent view (word is hidden server-side) */
        <div
          className={`flex min-h-[190px] flex-col items-center justify-center rounded-2xl border bg-[#0d0d0f]/90 p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.8)] backdrop-blur-md ${palette.borderClass}`}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-black/50">
            <EyeOff className="h-6 w-6 text-zinc-300" />
          </div>
          <h2 className="text-2xl font-normal text-white">
            {isMyTeam ? t.youGuessTitle : t.opponentTurnTitle}
          </h2>
          <p className="mt-1.5 max-w-sm text-sm text-zinc-400">
            {isMyTeam ? t.youGuessHint : t.opponentTurnHint}
          </p>
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-black/45 px-5 py-2 text-sm font-normal text-zinc-300">
            <span>{t.wordsPlayedLabel}:</span>
            <span className="text-2xl font-normal tabular-nums text-white">
              {turn.words.length}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
