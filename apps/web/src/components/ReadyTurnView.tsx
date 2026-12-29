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
        className={`rounded-3xl border bg-[#0d0d0f]/90 p-8 text-center shadow-[0_24px_80px_rgba(0,0,0,0.8)] backdrop-blur-md ${palette.borderClass}`}
      >
        <p className="text-xs font-normal uppercase tracking-[0.2em] text-zinc-400">
          {t.turnUpNext} · {t.roundLabel} {turn.round}
        </p>
        <h2 className={`mt-2 text-4xl font-normal sm:text-5xl ${palette.textClass}`}>
          {team?.name}
        </h2>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-black/45 p-4">
            <p className="text-xs font-normal uppercase tracking-[0.14em] text-zinc-500">
              {t.explainerLabel}
            </p>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-xl font-normal text-white">
              <Mic className="h-4 w-4 text-zinc-200" />
              {explainer?.name ?? "—"}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/45 p-4">
            <p className="text-xs font-normal uppercase tracking-[0.14em] text-zinc-500">
              {t.guessersLabel}
            </p>
            <p className="mt-1 text-xl font-normal text-zinc-200">
              {guessers.length > 0 ? guessers.map((g) => g.name).join(", ") : "—"}
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-2.5 text-sm text-zinc-300">
          <span className="rounded-full border border-white/[0.12] bg-white/[0.05] px-3.5 py-1 font-normal">
            {state.settings.turnDurationSec} {t.secondsShort}
          </span>
          <span className="rounded-full border border-white/[0.12] bg-white/[0.05] px-3.5 py-1 font-normal uppercase">
            {state.settings.wordLanguage}
          </span>
          <span className="rounded-full border border-white/[0.12] bg-white/[0.05] px-3.5 py-1 font-normal">
            {t.skippedLabel}: {state.settings.skipPenalty === -1 ? "−1" : "0"}
          </span>
        </div>

        {isExplainer ? (
          <div className="mt-8 space-y-3">
            <p className="text-lg font-normal text-white">{t.youExplainTitle}</p>
            <p className="text-sm text-zinc-400">{t.youExplainHint}</p>
            <button
              type="button"
              onClick={() => send({ type: "start_turn" })}
              className="mx-auto mt-2 flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-zinc-100 py-4 text-xl font-normal tracking-wide text-zinc-950 transition hover:bg-white active:scale-95"
            >
              <Play className="h-5 w-5 fill-current" />
              {t.startTurn}
            </button>
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-white/10 bg-black/45 py-4 text-base font-normal text-zinc-400">
            {t.waitingForExplainer}
          </div>
        )}
      </div>
    </div>
  );
}
