"use client";

import React from "react";
import { ArrowRight, Check, SkipForward } from "lucide-react";
import {
  calculateTurnDelta,
  TEAM_PALETTE,
  type ClientMessage,
  type PublicRoomState,
} from "@alias/shared";
import { useI18n } from "@/i18n";

interface ReviewTurnViewProps {
  state: PublicRoomState;
  send: (msg: ClientMessage) => void;
}

export function ReviewTurnView({ state, send }: ReviewTurnViewProps) {
  const { t } = useI18n();
  const turn = state.turn;
  if (!turn) return null;

  const me = state.players.find((p) => p.id === state.youPlayerId);
  const canEdit = Boolean(me && (me.isHost || me.id === turn.explainerId));
  const team = state.teams.find((tm) => tm.id === turn.teamId);
  const palette = TEAM_PALETTE[(team?.colorIndex ?? 0) % TEAM_PALETTE.length];
  const delta = calculateTurnDelta(turn.words, state.settings.skipPenalty);

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className={`text-xs font-bold uppercase tracking-wider ${palette.textClass}`}>
              {team?.name}
            </p>
            <h2 className="text-2xl font-black text-white">{t.reviewTitle}</h2>
          </div>
          <div className="rounded-2xl bg-slate-950/70 px-4 py-2 text-right">
            <p className="text-[11px] font-medium text-slate-400">{t.turnTotalDelta}</p>
            <p
              className={`text-2xl font-black tabular-nums ${
                delta > 0
                  ? "text-emerald-400"
                  : delta < 0
                    ? "text-rose-400"
                    : "text-slate-200"
              }`}
            >
              {delta > 0 ? `+${delta}` : delta}
            </p>
          </div>
        </div>

        <p className="mt-2 text-xs text-slate-400">
          {canEdit ? t.reviewSubtitleEditable : t.reviewSubtitleReadonly}
        </p>

        <div className="mt-5 max-h-[50vh] space-y-2 overflow-y-auto pr-1">
          {turn.words.length === 0 ? (
            <p className="rounded-2xl bg-slate-950/40 p-6 text-center text-sm text-slate-400">
              {t.noWordsPlayed}
            </p>
          ) : (
            turn.words.map((entry, idx) => {
              const isScored = entry.status === "scored";
              return (
                <button
                  key={`${entry.wordId}-${idx}`}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => send({ type: "toggle_review_word", index: idx })}
                  className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                    isScored
                      ? "border-emerald-400/30 bg-emerald-500/10 hover:bg-emerald-500/20"
                      : "border-amber-400/30 bg-amber-500/10 hover:bg-amber-500/20"
                  } disabled:cursor-default disabled:hover:bg-opacity-100`}
                >
                  <span className="text-base font-bold text-white">{entry.word}</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                      isScored
                        ? "bg-emerald-500/25 text-emerald-200"
                        : "bg-amber-500/25 text-amber-200"
                    }`}
                  >
                    {isScored ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        {t.scoredLabel} (+1)
                      </>
                    ) : (
                      <>
                        <SkipForward className="h-3.5 w-3.5" />
                        {t.skippedLabel} ({state.settings.skipPenalty === -1 ? "−1" : "0"})
                      </>
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="mt-6">
          {canEdit ? (
            <button
              type="button"
              onClick={() => send({ type: "confirm_turn" })}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-600 py-3.5 text-base font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 active:scale-[0.99]"
            >
              {t.confirmTurn}
              <ArrowRight className="h-5 w-5" />
            </button>
          ) : (
            <div className="rounded-2xl bg-slate-950/40 py-3.5 text-center text-sm text-slate-400">
              {t.waitingConfirm}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
