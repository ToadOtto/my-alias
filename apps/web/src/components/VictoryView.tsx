"use client";

import React from "react";
import { RotateCcw, Trophy } from "lucide-react";
import { TEAM_PALETTE, type ClientMessage, type PublicRoomState } from "@alias/shared";
import { useI18n } from "@/i18n";

interface VictoryViewProps {
  state: PublicRoomState;
  send: (msg: ClientMessage) => void;
}

export function VictoryView({ state, send }: VictoryViewProps) {
  const { t } = useI18n();
  const me = state.players.find((p) => p.id === state.youPlayerId);
  const isHost = Boolean(me?.isHost);

  const sortedTeams = state.teams
    .filter((team) =>
      state.activeTeamOrder.length > 0
        ? state.activeTeamOrder.includes(team.id)
        : true
    )
    .slice()
    .sort((a, b) => b.score - a.score);

  const winner =
    sortedTeams.find((tm) => tm.id === state.winnerTeamId) ?? sortedTeams[0];
  const winnerPalette =
    TEAM_PALETTE[(winner?.colorIndex ?? 0) % TEAM_PALETTE.length];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div
        className={`rounded-3xl border border-white/20 bg-[#0d0d0f]/90 p-8 text-center shadow-[0_24px_80px_rgba(0,0,0,0.85)] backdrop-blur-md`}
      >
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-white/[0.08] text-zinc-100">
          <Trophy className="h-9 w-9" />
        </div>
        <p className="text-xs font-normal uppercase tracking-[0.22em] text-zinc-400">
          {t.victoryTitle}
        </p>
        <h2 className={`mt-1 text-5xl font-normal ${winnerPalette.textClass}`}>
          {winner?.name}
        </h2>
        <p className="mt-2 text-3xl font-normal tabular-nums text-white">
          {winner?.score} {t.pointsShort}
        </p>
      </div>

      <div className="space-y-3 rounded-3xl border border-white/[0.12] bg-[#0d0d0f]/90 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.8)] backdrop-blur-md">
        {sortedTeams.map((team, index) => {
          const palette = TEAM_PALETTE[team.colorIndex % TEAM_PALETTE.length];
          const totalWords = team.totalScored + team.totalSkipped;
          const accuracy =
            totalWords > 0 ? Math.round((team.totalScored / totalWords) * 100) : 0;

          return (
            <div
              key={team.id}
              className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-black/45 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-base font-normal text-zinc-100">
                  #{index + 1}
                </span>
                <div>
                  <p className={`text-xl font-normal ${palette.textClass}`}>{team.name}</p>
                  <p className="text-sm text-zinc-400">
                    {t.statTurns}: {team.turnsPlayed} · {t.statGuessed}:{" "}
                    {team.totalScored} · {t.statSkipped}: {team.totalSkipped} ·{" "}
                    {t.statAccuracy}: {accuracy}%
                  </p>
                </div>
              </div>
              <span className="text-3xl font-normal tabular-nums text-white">
                {team.score}
              </span>
            </div>
          );
        })}

        <div className="pt-3">
          {isHost ? (
            <button
              type="button"
              onClick={() => send({ type: "play_again" })}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-100 py-3.5 text-lg font-normal tracking-wide text-zinc-950 transition hover:bg-white"
            >
              <RotateCcw className="h-5 w-5" />
              {t.playAgain}
            </button>
          ) : (
            <p className="text-center text-base text-zinc-400">{t.waitingHostRematch}</p>
          )}
        </div>
      </div>
    </div>
  );
}
