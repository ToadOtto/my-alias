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
      <div className="flex flex-col gap-3 rounded-3xl border border-amber-400/30 bg-slate-900/75 p-5 shadow-xl backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300">
            <Smartphone className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-black text-white sm:text-2xl">
              {t.localSetupTitle}
            </h1>
            <p className="text-xs text-slate-300 sm:text-sm">
              {t.localSetupSubtitle}
            </p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200">
          <Users className="h-3.5 w-3.5 text-amber-400" />
          {players.length} / {MAX_PLAYERS}
        </span>
      </div>

      {validation.hasSinglePlayerTeamWarning && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-400/30 bg-indigo-500/10 p-3.5 text-xs text-indigo-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
          <span>{t.singlePlayerWarning}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Teams & Players */}
        <section className="space-y-4 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Users className="h-5 w-5 text-indigo-400" />
              {t.teamsTitle}
            </h2>
            {teams.length < MAX_TEAMS && (
              <button
                type="button"
                onClick={onAddTeam}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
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
                  className={`flex flex-col rounded-2xl border p-4 ${palette.bgClass} ${palette.borderClass}`}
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
                      className={`w-full rounded-lg bg-transparent text-base font-bold outline-none focus:bg-white/10 focus:px-2 ${palette.textClass}`}
                    />
                    {teams.length > MIN_TEAMS && (
                      <button
                        type="button"
                        onClick={() => onRemoveTeam(team.id)}
                        title={t.removeTeam}
                        className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <ul className="mt-3 min-h-[72px] flex-1 space-y-1.5">
                    {members.length === 0 ? (
                      <li className="text-xs italic text-slate-400">{t.emptyTeam}</li>
                    ) : (
                      members.map((player) => (
                        <li
                          key={player.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/60 px-2.5 py-1.5 text-sm"
                        >
                          <span className="truncate font-medium text-slate-100">
                            {player.name}
                          </span>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onMovePlayer(player.id)}
                              title={t.localMovePlayer}
                              className="rounded p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                            >
                              <ArrowLeftRight className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemovePlayer(player.id)}
                              title={t.localRemovePlayer}
                              className="rounded p-1 text-slate-400 transition hover:bg-white/10 hover:text-rose-400"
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
                      className="min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950/70 px-3 py-2 text-xs font-medium text-white outline-none placeholder:text-slate-500 focus:border-white/40 disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={isFull || !(draftNames[team.id] ?? "").trim()}
                      className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/25 disabled:opacity-40"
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
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Settings2 className="h-5 w-5 text-emerald-400" />
            {t.settingsTitle}
          </h2>

          <div className="space-y-5 rounded-3xl border border-white/10 bg-slate-900/70 p-5">
            {/* Turn duration */}
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-200">{t.turnDuration}</span>
                <span className="font-bold tabular-nums text-indigo-300">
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
                    className={`rounded-lg py-1 text-xs font-semibold transition ${
                      settings.turnDurationSec === sec
                        ? "bg-indigo-500 text-white"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            {/* Target score */}
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-200">{t.targetScore}</span>
                <span className="font-bold tabular-nums text-emerald-300">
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
                    className={`rounded-lg py-1 text-xs font-semibold transition ${
                      settings.targetScore === pts
                        ? "bg-emerald-500 text-slate-950"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {pts}
                  </button>
                ))}
              </div>
            </div>

            {/* Skip penalty */}
            <div>
              <span className="text-sm font-medium text-slate-200">{t.skipPenalty}</span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {([0, -1] as const).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onUpdateSettings({ skipPenalty: val })}
                    className={`rounded-xl py-2 text-xs font-semibold transition ${
                      settings.skipPenalty === val
                        ? "bg-amber-500 text-slate-950"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {val === -1 ? t.skipPenaltyMinusOne : t.skipPenaltyZero}
                  </button>
                ))}
              </div>
            </div>

            {/* Dictionary language */}
            <div>
              <span className="text-sm font-medium text-slate-200">{t.wordLanguage}</span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ wordLanguage: "ru" })}
                  className={`rounded-xl py-2 text-xs font-semibold transition ${
                    settings.wordLanguage === "ru"
                      ? "bg-indigo-500 text-white"
                      : "bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  🇷🇺 {t.wordLangRu}
                  {wordCounts.ru > 0 && (
                    <span className="ml-1 opacity-75">
                      ({Math.round(wordCounts.ru / 1000)}k)
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ wordLanguage: "en" })}
                  className={`rounded-xl py-2 text-xs font-semibold transition ${
                    settings.wordLanguage === "en"
                      ? "bg-indigo-500 text-white"
                      : "bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  🇬🇧 {t.wordLangEn}
                  {wordCounts.en > 0 && (
                    <span className="ml-1 opacity-75">
                      ({Math.round(wordCounts.en / 1000)}k)
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Difficulty */}
            <div>
              <span className="text-sm font-medium text-slate-200">{t.difficulty}</span>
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
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                      settings.difficulty === key
                        ? "bg-violet-500 text-white"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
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
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 py-3.5 text-base font-black text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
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
                <p className="mt-2 text-center text-xs text-rose-300">{t.needTwoTeams}</p>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
