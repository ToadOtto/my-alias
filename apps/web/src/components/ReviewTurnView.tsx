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
      <div className="rounded-3xl border border-white/[0.12] bg-[#0d0d0f]/90 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.8)] backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className={`text-sm font-normal uppercase tracking-[0.16em] ${palette.textClass}`}>
              {team?.name}
            </p>
            <h2 className="text-3xl font-normal text-white">{t.reviewTitle}</h2>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/50 px-4 py-2 text-right">
            <p className="text-xs font-normal text-zinc-400">{t.turnTotalDelta}</p>
            <p
              className={`text-3xl font-normal tabular-nums ${
                delta > 0
                  ? "text-white"
                  : delta < 0
                    ? "text-zinc-500"
                    : "text-zinc-300"
              }`}
            >
              {delta > 0 ? `+${delta}` : delta}
            </p>
          </div>
        </div>

        <p className="mt-2 text-sm text-zinc-400">
          {canEdit ? t.reviewSubtitleEditable : t.reviewSubtitleReadonly}
        </p>

        <div className="mt-5 max-h-[50vh] space-y-2 overflow-y-auto pr-1">
          {turn.words.length === 0 ? (
            <p className="rounded-2xl border border-white/10 bg-black/45 p-6 text-center text-base text-zinc-400">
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
                      ? "border-white/30 bg-white/[0.09] hover:bg-white/[0.14]"
                      : "border-white/10 bg-white/[0.02] hover:bg-white/[0.06]"
                  } disabled:cursor-default`}
                >
                  <span className={`text-xl font-normal ${isScored ? "text-white" : "text-zinc-400"}`}>
                    {entry.word}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-normal ${
                      isScored
                        ? "bg-zinc-100 text-zinc-950"
                        : "border border-white/15 text-zinc-400"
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
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-100 py-3.5 text-lg font-normal tracking-wide text-zinc-950 transition hover:bg-white active:scale-[0.99]"
            >
              {t.confirmTurn}
              <ArrowRight className="h-5 w-5" />
            </button>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-black/45 py-3.5 text-center text-base text-zinc-400">
              {t.waitingConfirm}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
