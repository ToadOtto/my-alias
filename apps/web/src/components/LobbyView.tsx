"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  Crown,
  Play,
  Plus,
  Settings2,
  Trash2,
  Users,
  AlertTriangle,
  X,
} from "lucide-react";
import {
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
  validateCanStart,
  type ClientMessage,
  type PublicRoomState,
  type RoomSettings,
} from "@alias/shared";
import { useI18n } from "@/i18n";

interface LobbyViewProps {
  state: PublicRoomState;
  send: (msg: ClientMessage) => void;
}

export function LobbyView({ state, send }: LobbyViewProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const me = state.players.find((p) => p.id === state.youPlayerId);
  const isHost = Boolean(me?.isHost);
  const validation = validateCanStart(state.teams, state.players);

  const copyInvite = async () => {
    try {
      const url = `${window.location.origin}/room/${state.code}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard failures
    }
  };

  const updateSettings = (patch: Partial<RoomSettings>) => {
    if (!isHost) return;
    send({ type: "update_settings", settings: patch });
  };

  return (
    <div className="space-y-6">
      {/* Room header */}
      <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-slate-900/70 p-5 shadow-xl backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {t.roomCode}
          </p>
          <div className="mt-1 flex items-center gap-3">
            <span className="font-mono text-4xl font-black tracking-[0.2em] text-white">
              {state.code}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-slate-200">
              <Users className="h-3.5 w-3.5 text-indigo-400" />
              {state.players.length} / {MAX_PLAYERS}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={copyInvite}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-indigo-400/40 bg-indigo-500/20 px-4 py-3 text-sm font-semibold text-indigo-100 transition hover:bg-indigo-500/30"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
          {copied ? t.copied : t.copyLink}
        </button>
      </div>

      {/* Warnings */}
      {state.usingFallbackWords && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>{t.fallbackWordsWarning}</span>
        </div>
      )}

      {state.hasSinglePlayerTeamWarning && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-indigo-400/30 bg-indigo-500/10 p-3.5 text-xs text-indigo-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
          <span>{t.singlePlayerWarning}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Teams column */}
        <section className="space-y-4 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Users className="h-5 w-5 text-indigo-400" />
              {t.teamsTitle}
            </h2>
            {isHost && state.teams.length < MAX_TEAMS && (
              <button
                type="button"
                onClick={() => send({ type: "add_team" })}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.addTeam}
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {state.teams.map((team) => {
              const palette = TEAM_PALETTE[team.colorIndex % TEAM_PALETTE.length];
              const members = state.players.filter((p) => p.teamId === team.id);
              const isMyTeam = me?.teamId === team.id;

              return (
                <div
                  key={team.id}
                  className={`flex flex-col rounded-2xl border p-4 transition ${
                    isMyTeam
                      ? `${palette.bgClass} ${palette.borderClass}`
                      : "border-white/10 bg-slate-900/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    {isHost ? (
                      <input
                        type="text"
                        defaultValue={team.name}
                        key={team.name}
                        maxLength={24}
                        onBlur={(e) => {
                          const next = e.target.value.trim();
                          if (next && next !== team.name) {
                            send({ type: "rename_team", teamId: team.id, name: next });
                          }
                        }}
                        className={`w-full rounded-lg bg-transparent text-base font-bold outline-none focus:bg-white/10 focus:px-2 ${palette.textClass}`}
                      />
                    ) : (
                      <h3 className={`truncate text-base font-bold ${palette.textClass}`}>
                        {team.name}
                      </h3>
                    )}

                    {isHost && state.teams.length > MIN_TEAMS && (
                      <button
                        type="button"
                        onClick={() => send({ type: "remove_team", teamId: team.id })}
                        title={t.removeTeam}
                        className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <ul className="mt-3 min-h-[72px] flex-1 space-y-1.5">
                    {members.length === 0 ? (
                      <li className="text-xs italic text-slate-500">{t.emptyTeam}</li>
                    ) : (
                      members.map((player) => (
                        <li
                          key={player.id}
                          className="flex items-center justify-between rounded-xl bg-slate-950/50 px-2.5 py-1.5 text-sm"
                        >
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                player.connected ? "bg-emerald-400" : "bg-slate-500"
                              }`}
                            />
                            <span
                              className={`truncate font-medium ${
                                player.id === state.youPlayerId ? "text-white" : "text-slate-200"
                              }`}
                            >
                              {player.name}
                            </span>
                            {player.isHost && (
                              <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                            )}
                            {!player.connected && (
                              <span className="text-[10px] text-slate-400">
                                ({t.offlineBadge})
                              </span>
                            )}
                          </span>
                          {isHost && player.id !== state.youPlayerId && (
                            <button
                              type="button"
                              onClick={() =>
                                send({ type: "kick_player", playerId: player.id })
                              }
                              title={t.kickPlayer}
                              className="rounded p-0.5 text-slate-500 hover:text-rose-400"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </li>
                      ))
                    )}
                  </ul>

                  <button
                    type="button"
                    disabled={isMyTeam}
                    onClick={() => send({ type: "select_team", teamId: team.id })}
                    className={`mt-3 w-full rounded-xl py-2 text-xs font-semibold transition ${
                      isMyTeam
                        ? `${palette.badgeClass} cursor-default`
                        : "border border-white/10 bg-white/5 text-slate-200 hover:bg-white/15"
                    }`}
                  >
                    {isMyTeam ? t.yourTeam : t.joinTeam}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Settings column */}
        <section className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Settings2 className="h-5 w-5 text-emerald-400" />
              {t.settingsTitle}
            </h2>
            {!isHost && (
              <span className="text-[11px] text-slate-400">{t.hostEditsHint}</span>
            )}
          </div>

          <div className="space-y-5 rounded-3xl border border-white/10 bg-slate-900/70 p-5">
            {/* Turn duration */}
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-200">{t.turnDuration}</span>
                <span className="font-bold tabular-nums text-indigo-300">
                  {state.settings.turnDurationSec} {t.secondsShort}
                </span>
              </div>
              <input
                type="range"
                min={TURN_DURATION_MIN}
                max={TURN_DURATION_MAX}
                step={5}
                disabled={!isHost}
                value={state.settings.turnDurationSec}
                onChange={(e) =>
                  updateSettings({ turnDurationSec: Number(e.target.value) })
                }
                className="mt-2 w-full cursor-pointer disabled:opacity-50"
              />
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {TURN_DURATION_PRESETS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    disabled={!isHost}
                    onClick={() => updateSettings({ turnDurationSec: sec })}
                    className={`rounded-lg py-1 text-xs font-semibold transition disabled:opacity-60 ${
                      state.settings.turnDurationSec === sec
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
                  {state.settings.targetScore} {t.pointsShort}
                </span>
              </div>
              <input
                type="range"
                min={TARGET_SCORE_MIN}
                max={TARGET_SCORE_MAX}
                step={5}
                disabled={!isHost}
                value={state.settings.targetScore}
                onChange={(e) =>
                  updateSettings({ targetScore: Number(e.target.value) })
                }
                className="mt-2 w-full cursor-pointer disabled:opacity-50"
              />
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                {TARGET_SCORE_PRESETS.map((pts) => (
                  <button
                    key={pts}
                    type="button"
                    disabled={!isHost}
                    onClick={() => updateSettings({ targetScore: pts })}
                    className={`rounded-lg py-1 text-xs font-semibold transition disabled:opacity-60 ${
                      state.settings.targetScore === pts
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
                    disabled={!isHost}
                    onClick={() => updateSettings({ skipPenalty: val })}
                    className={`rounded-xl py-2 text-xs font-semibold transition disabled:opacity-60 ${
                      state.settings.skipPenalty === val
                        ? "bg-amber-500 text-slate-950"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {val === -1 ? t.skipPenaltyMinusOne : t.skipPenaltyZero}
                  </button>
                ))}
              </div>
            </div>

            {/* Dictionary language (independent from UI language) */}
            <div>
              <span className="text-sm font-medium text-slate-200">{t.wordLanguage}</span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() => updateSettings({ wordLanguage: "ru" })}
                  className={`rounded-xl py-2 text-xs font-semibold transition disabled:opacity-60 ${
                    state.settings.wordLanguage === "ru"
                      ? "bg-indigo-500 text-white"
                      : "bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  🇷🇺 {t.wordLangRu}
                  {state.wordCounts.ru > 0 && (
                    <span className="ml-1 opacity-75">
                      ({Math.round(state.wordCounts.ru / 1000)}k)
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() => updateSettings({ wordLanguage: "en" })}
                  className={`rounded-xl py-2 text-xs font-semibold transition disabled:opacity-60 ${
                    state.settings.wordLanguage === "en"
                      ? "bg-indigo-500 text-white"
                      : "bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  🇬🇧 {t.wordLangEn}
                  {state.wordCounts.en > 0 && (
                    <span className="ml-1 opacity-75">
                      ({Math.round(state.wordCounts.en / 1000)}k)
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
                    disabled={!isHost}
                    onClick={() => updateSettings({ difficulty: key })}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition disabled:opacity-60 ${
                      state.settings.difficulty === key
                        ? "bg-violet-500 text-white"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {isHost ? (
              <div className="pt-2">
                <button
                  type="button"
                  disabled={!validation.ok}
                  onClick={() => send({ type: "start_game" })}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-600 py-3.5 text-base font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Play className="h-5 w-5 fill-current" />
                  {t.startGame}
                </button>
                {!validation.ok && (
                  <p className="mt-2 text-center text-xs text-rose-300">{t.needTwoTeams}</p>
                )}
              </div>
            ) : (
              <p className="pt-2 text-center text-xs text-slate-400">
                {t.waitingHostStart}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
