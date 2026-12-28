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
        className={`rounded-3xl border p-8 text-center shadow-2xl ${winnerPalette.bgClass} ${winnerPalette.borderClass}`}
      >
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
          <Trophy className="h-9 w-9" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
          {t.victoryTitle}
        </p>
        <h2 className={`mt-1 text-4xl font-black ${winnerPalette.textClass}`}>
          {winner?.name}
        </h2>
        <p className="mt-2 text-2xl font-extrabold tabular-nums text-white">
          {winner?.score} {t.pointsShort}
        </p>
      </div>

      <div className="space-y-3 rounded-3xl border border-white/10 bg-slate-900/80 p-5">
        {sortedTeams.map((team, index) => {
          const palette = TEAM_PALETTE[team.colorIndex % TEAM_PALETTE.length];
          const totalWords = team.totalScored + team.totalSkipped;
          const accuracy =
            totalWords > 0 ? Math.round((team.totalScored / totalWords) * 100) : 0;

          return (
            <div
              key={team.id}
              className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/50 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-sm font-black text-white">
                  #{index + 1}
                </span>
                <div>
                  <p className={`font-bold ${palette.textClass}`}>{team.name}</p>
                  <p className="text-xs text-slate-400">
                    {t.statTurns}: {team.turnsPlayed} · {t.statGuessed}:{" "}
                    {team.totalScored} · {t.statSkipped}: {team.totalSkipped} ·{" "}
                    {t.statAccuracy}: {accuracy}%
                  </p>
                </div>
              </div>
              <span className="text-2xl font-black tabular-nums text-white">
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
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-600 py-3.5 text-base font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110"
            >
              <RotateCcw className="h-5 w-5" />
              {t.playAgain}
            </button>
          ) : (
            <p className="text-center text-sm text-slate-400">{t.waitingHostRematch}</p>
          )}
        </div>
      </div>
    </div>
  );
}
