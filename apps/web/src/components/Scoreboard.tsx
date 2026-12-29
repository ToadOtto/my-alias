"use client";

import React from "react";
import { TEAM_PALETTE, type Team } from "@alias/shared";
import { useI18n } from "@/i18n";

interface ScoreboardProps {
  teams: Team[];
  activeTeamOrder: string[];
  activeTeamId?: string | null;
  targetScore: number;
  round?: number;
}

export function Scoreboard({
  teams,
  activeTeamOrder,
  activeTeamId,
  targetScore,
  round,
}: ScoreboardProps) {
  const { t } = useI18n();
  const visibleTeams =
    activeTeamOrder.length > 0
      ? teams.filter((team) => activeTeamOrder.includes(team.id))
      : teams;

  return (
    <div className="w-full space-y-2.5">
      <div className="flex items-center justify-between text-sm font-normal tracking-wide text-zinc-400">
        <span>
          {round ? `${t.roundLabel} ${round}` : t.teamsTitle}
        </span>
        <span>
          {t.targetLabel}: <span className="text-zinc-100">{targetScore} {t.pointsShort}</span>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {visibleTeams.map((team) => {
          const palette = TEAM_PALETTE[team.colorIndex % TEAM_PALETTE.length];
          const isActive = activeTeamId === team.id;
          const pct = Math.max(0, Math.min(100, (team.score / Math.max(1, targetScore)) * 100));

          return (
            <div
              key={team.id}
              className={`rounded-2xl border p-3 backdrop-blur-md transition ${
                isActive
                  ? `${palette.bgClass} ${palette.borderClass} ring-1 ring-white/25`
                  : "border-white/10 bg-[#0d0d0f]/85"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`truncate text-base font-normal ${palette.textClass}`}>
                  {team.name}
                </span>
                <span className="text-2xl font-normal tabular-nums text-white">
                  {team.score}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${palette.barClass}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
