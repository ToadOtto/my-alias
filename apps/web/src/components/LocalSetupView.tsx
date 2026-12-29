"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Loader2,
  Play,
  Plus,
  Settings2,
  Smartphone,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  MAX_TEAMS,
  MIN_TEAMS,
  TARGET_SCORE_MAX,
  TARGET_SCORE_MIN,
  TARGET_SCORE_PRESETS,
  TEAM_PALETTE,
  TURN_DURATION_MAX,
  TURN_DURATION_MIN,
  TURN_DURATION_PRESETS,
  sanitizeDisplayName,
  validateCanStart,
  type Player,
  type RoomSettings,
  type Team,
  type WordCounts,
} from "@alias/shared";
import { useI18n } from "@/i18n";

interface LocalSetupViewProps {
  teams: Team[];
  players: Player[];
  settings: RoomSettings;
  wordCounts: WordCounts;
  starting: boolean;
  onAddPlayer: (teamId: string, name: string) => void;
  onRemovePlayer: (playerId: string) => void;
  onMovePlayer: (playerId: string) => void;
  onAddTeam: () => void;
  onRemoveTeam: (teamId: string) => void;
  onRenameTeam: (teamId: string, name: string) => void;
  onUpdateSettings: (patch: Partial<RoomSettings>) => void;
  onStartGame: () => void;
}

export function LocalSetupView({
  teams,
  players,
  settings,
  wordCounts,
  starting,
  onAddPlayer,
  onRemovePlayer,
  onMovePlayer,
  onAddTeam,
  onRemoveTeam,
  onRenameTeam,
  onUpdateSettings,
  onStartGame,
}: LocalSetupViewProps) {
  const { t } = useI18n();
  const [draftNames, setDraftNames] = useState<Record<string, string>>({});

  const validation = validateCanStart(teams, players);
  const isFull = players.length >= MAX_PLAYERS;

  const handleSubmitPlayer = (e: React.FormEvent, teamId: string) => {
    e.preventDefault();
    if (isFull) return;
    const clean = sanitizeDisplayName(draftNames[teamId] ?? "", MAX_NAME_LENGTH);
    if (!clean) return;
    onAddPlayer(teamId, clean);
    setDraftNames((prev) => ({ ...prev, [teamId]: "" }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-3xl border border-white/[0.12] bg-[#0d0d0f]/90 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.75)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] text-zinc-100">
            <Smartphone className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-normal text-zinc-50 sm:text-3xl">
              {t.localSetupTitle}
            </h1>
            <p className="text-sm text-zinc-400 sm:text-base">
              {t.localSetupSubtitle}
            </p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-sm font-normal text-zinc-200">
          <Users className="h-3.5 w-3.5 text-zinc-300" />
          {players.length} / {MAX_PLAYERS}
        </span>
      </div>

      {validation.hasSinglePlayerTeamWarning && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-white/15 bg-white/[0.04] p-3.5 text-sm text-zinc-300 backdrop-blur-md">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-zinc-300" />
          <span>{t.singlePlayerWarning}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Teams & Players */}
        <section className="space-y-4 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-2xl font-normal text-zinc-50">
              <Users className="h-5 w-5 text-zinc-300" />
              {t.teamsTitle}
            </h2>
            {teams.length < MAX_TEAMS && (
              <button
                type="button"
                onClick={onAddTeam}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-sm font-normal text-zinc-200 transition hover:bg-white/[0.12]"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.addTeam}
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {teams.map((team) => {
              const palette = TEAM_PALETTE[team.colorIndex % TEAM_PALETTE.length];
              const members = players.filter((p) => p.teamId === team.id);

              return (
                <div
                  key={team.id}
                  className={`flex flex-col rounded-2xl border p-4 backdrop-blur-md ${palette.bgClass} ${palette.borderClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      defaultValue={team.name}
                      key={team.name}
                      maxLength={24}
                      onBlur={(e) => {
                        const next = e.target.value.trim();
                        if (next && next !== team.name) {
                          onRenameTeam(team.id, next);
                        }
                      }}
                      className={`w-full rounded-lg bg-transparent text-xl font-normal outline-none focus:bg-white/10 focus:px-2 ${palette.textClass}`}
                    />
                    {teams.length > MIN_TEAMS && (
                      <button
                        type="button"
                        onClick={() => onRemoveTeam(team.id)}
                        title={t.removeTeam}
                        className="rounded-lg p-1 text-zinc-500 transition hover:bg-white/10 hover:text-zinc-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <ul className="mt-3 min-h-[72px] flex-1 space-y-1.5">
                    {members.length === 0 ? (
                      <li className="text-sm italic text-zinc-500">{t.emptyTeam}</li>
                    ) : (
                      members.map((player) => (
                        <li
                          key={player.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-black/45 px-3 py-1.5 text-base"
                        >
                          <span className="truncate font-normal text-zinc-100">
                            {player.name}
                          </span>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onMovePlayer(player.id)}
                              title={t.localMovePlayer}
                              className="rounded p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                            >
                              <ArrowLeftRight className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemovePlayer(player.id)}
                              title={t.localRemovePlayer}
                              className="rounded p-1 text-zinc-500 transition hover:bg-white/10 hover:text-zinc-100"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      ))
                    )}
                  </ul>

                  <form
                    onSubmit={(e) => handleSubmitPlayer(e, team.id)}
                    className="mt-3 flex gap-1.5"
                  >
                    <input
                      type="text"
                      value={draftNames[team.id] ?? ""}
                      onChange={(e) =>
                        setDraftNames((prev) => ({
                          ...prev,
                          [team.id]: e.target.value,
                        }))
                      }
                      maxLength={MAX_NAME_LENGTH}
                      disabled={isFull}
                      placeholder={
                        isFull ? t.localMaxPlayersReached : t.localAddPlayerPlaceholder
                      }
                      className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#070708]/90 px-3 py-2 text-sm font-normal text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-white/50 disabled:opacity-40"
                    />
                    <button
                      type="submit"
                      disabled={isFull || !(draftNames[team.id] ?? "").trim()}
                      className="inline-flex shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/[0.1] px-3 py-2 text-sm font-normal text-zinc-100 transition hover:bg-white/[0.2] disabled:opacity-35"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              );
            })}
          </div>
        </section>

        {/* Settings */}
        <section className="space-y-4 lg:col-span-2">
          <h2 className="flex items-center gap-2 text-2xl font-normal text-zinc-50">
            <Settings2 className="h-5 w-5 text-zinc-300" />
            {t.settingsTitle}
          </h2>

          <div className="space-y-5 rounded-3xl border border-white/[0.12] bg-[#0d0d0f]/90 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.75)] backdrop-blur-md">
            {/* Turn duration */}
            <div>
              <div className="flex items-center justify-between text-base">
                <span className="font-normal text-zinc-200">{t.turnDuration}</span>
                <span className="font-normal tabular-nums text-zinc-100">
                  {settings.turnDurationSec} {t.secondsShort}
                </span>
              </div>
              <input
                type="range"
                min={TURN_DURATION_MIN}
                max={TURN_DURATION_MAX}
                step={5}
                value={settings.turnDurationSec}
                onChange={(e) =>
                  onUpdateSettings({ turnDurationSec: Number(e.target.value) })
                }
                className="mt-2 w-full cursor-pointer"
              />
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {TURN_DURATION_PRESETS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => onUpdateSettings({ turnDurationSec: sec })}
                    className={`rounded-lg border py-1 text-sm font-normal transition ${
                      settings.turnDurationSec === sec
                        ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                        : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1]"
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            {/* Target score */}
            <div>
              <div className="flex items-center justify-between text-base">
                <span className="font-normal text-zinc-200">{t.targetScore}</span>
                <span className="font-normal tabular-nums text-zinc-100">
                  {settings.targetScore} {t.pointsShort}
                </span>
              </div>
              <input
                type="range"
                min={TARGET_SCORE_MIN}
                max={TARGET_SCORE_MAX}
                step={5}
                value={settings.targetScore}
                onChange={(e) =>
                  onUpdateSettings({ targetScore: Number(e.target.value) })
                }
                className="mt-2 w-full cursor-pointer"
              />
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {TARGET_SCORE_PRESETS.map((pts) => (
                  <button
                    key={pts}
                    type="button"
                    onClick={() => onUpdateSettings({ targetScore: pts })}
                    className={`rounded-lg border py-1 text-sm font-normal transition ${
                      settings.targetScore === pts
                        ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                        : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1]"
                    }`}
                  >
                    {pts}
                  </button>
                ))}
              </div>
            </div>

            {/* Skip penalty */}
            <div>
              <span className="text-base font-normal text-zinc-200">{t.skipPenalty}</span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {([0, -1] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onUpdateSettings({ skipPenalty: val })}
                    className={`rounded-xl border py-2 text-sm font-normal transition ${
                      settings.skipPenalty === val
                        ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                        : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1]"
                    }`}
                  >
                    {val === -1 ? t.skipPenaltyMinusOne : t.skipPenaltyZero}
                  </button>
                ))}
              </div>
            </div>

            {/* Dictionary language */}
            <div>
              <span className="text-base font-normal text-zinc-200">{t.wordLanguage}</span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ wordLanguage: "ru" })}
                  className={`rounded-xl border py-2 text-sm font-normal transition ${
                    settings.wordLanguage === "ru"
                      ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                      : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1]"
                  }`}
                >
                  RU · {t.wordLangRu}
                  {wordCounts.ru > 0 && (
                    <span className="ml-1 opacity-70">
                      ({Math.round(wordCounts.ru / 1000)}k)
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ wordLanguage: "en" })}
                  className={`rounded-xl border py-2 text-sm font-normal transition ${
                    settings.wordLanguage === "en"
                      ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                      : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1]"
                  }`}
                >
                  EN · {t.wordLangEn}
                  {wordCounts.en > 0 && (
                    <span className="ml-1 opacity-70">
                      ({Math.round(wordCounts.en / 1000)}k)
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Difficulty */}
            <div>
              <span className="text-base font-normal text-zinc-200">{t.difficulty}</span>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {(
                  [
                    ["all", t.diffAll],
                    ["easy", t.diffEasy],
                    ["medium", t.diffMedium],
                    ["hard", t.diffHard],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onUpdateSettings({ difficulty: key })}
                    className={`rounded-lg border py-1.5 text-sm font-normal transition ${
                      settings.difficulty === key
                        ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                        : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                disabled={!validation.ok || starting}
                onClick={onStartGame}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-100 py-3.5 text-lg font-normal tracking-wide text-zinc-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-35"
              >
                {starting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    {t.localLoadingWords}
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5 fill-current" />
                    {t.startGame}
                  </>
                )}
              </button>
              {!validation.ok && (
                <p className="mt-2 text-center text-sm text-zinc-400">{t.needTwoTeams}</p>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
