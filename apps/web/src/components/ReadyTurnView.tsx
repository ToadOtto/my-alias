"use client";

import React from "react";
import { Play, Mic } from "lucide-react";
import { TEAM_PALETTE, type ClientMessage, type PublicRoomState } from "@alias/shared";
import { useI18n } from "@/i18n";
import { Scoreboard } from "./Scoreboard";

interface ReadyTurnViewProps {
  state: PublicRoomState;
  send: (msg: ClientMessage) => void;
}

export function ReadyTurnView({ state, send }: ReadyTurnViewProps) {
  const { t } = useI18n();
  const turn = state.turn;
  if (!turn) return null;

  const team = state.teams.find((tm) => tm.id === turn.teamId);
  const palette = TEAM_PALETTE[(team?.colorIndex ?? 0) % TEAM_PALETTE.length];
  const explainer = state.players.find((p) => p.id === turn.explainerId);
  const guessers = state.players.filter(
    (p) => p.teamId === turn.teamId && p.id !== turn.explainerId
  );
  const isExplainer = state.youPlayerId === turn.explainerId;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Scoreboard
        teams={state.teams}
        activeTeamOrder={state.activeTeamOrder}
        activeTeamId={turn.teamId}
        targetScore={state.settings.targetScore}
        round={turn.round}
      />

      <div
        className={`rounded-3xl border p-8 text-center shadow-2xl ${palette.bgClass} ${palette.borderClass}`}
      >
        <p className="text-xs font-bold uppercase tracking-widest text-slate-300">
          {t.turnUpNext} · {t.roundLabel} {turn.round}
        </p>
        <h2 className={`mt-2 text-3xl font-black sm:text-4xl ${palette.textClass}`}>
          {team?.name}
        </h2>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-slate-950/50 p-4">
            <p className="text-xs font-medium text-slate-400">{t.explainerLabel}</p>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-lg font-bold text-white">
              <Mic className="h-4 w-4 text-amber-400" />
              {explainer?.name ?? "—"}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-950/50 p-4">
            <p className="text-xs font-medium text-slate-400">{t.guessersLabel}</p>
            <p className="mt-1 text-lg font-bold text-slate-200">
              {guessers.length > 0 ? guessers.map((g) => g.name).join(", ") : "—"}
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-3 text-xs text-slate-300">
          <span className="rounded-full bg-white/10 px-3 py-1 font-semibold">
            {state.settings.turnDurationSec} {t.secondsShort}
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1 font-semibold uppercase">
            {state.settings.wordLanguage}
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1 font-semibold">
            {t.skippedLabel}: {state.settings.skipPenalty === -1 ? "−1" : "0"}
          </span>
        </div>

        {isExplainer ? (
          <div className="mt-8 space-y-3">
            <p className="text-sm font-semibold text-white">{t.youExplainTitle}</p>
            <p className="text-xs text-slate-300">{t.youExplainHint}</p>
            <button
              type="button"
              onClick={() => send({ type: "start_turn" })}
              className="mx-auto mt-2 flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-4 text-lg font-black text-slate-950 shadow-xl shadow-emerald-500/25 transition hover:bg-emerald-400 active:scale-95"
            >
              <Play className="h-5 w-5 fill-current" />
              {t.startTurn}
            </button>
          </div>
        ) : (
          <div className="mt-8 rounded-2xl bg-slate-950/40 py-4 text-sm font-medium text-slate-300">
            {t.waitingForExplainer}
          </div>
        )}
      </div>
    </div>
  );
}
