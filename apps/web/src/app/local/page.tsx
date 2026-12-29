"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Smartphone } from "lucide-react";
import {
  DEFAULT_SETTINGS,
  MAX_PLAYERS,
  MAX_TEAMS,
  MIN_TEAMS,
  TEAM_PALETTE,
  calculateTurnCounts,
  calculateTurnDelta,
  clampSettings,
  evaluateWinner,
  validateCanStart,
  type ClientMessage,
  type Player,
  type PublicRoomState,
  type RoomPhase,
  type RoomSettings,
  type Team,
  type TurnState,
  type WordCard,
  type WordCounts,
} from "@alias/shared";
import { useI18n } from "@/i18n";
import { fetchHealth, fetchWordsBatch } from "@/lib/api";
import { LocalSetupView } from "@/components/LocalSetupView";
import { ReadyTurnView } from "@/components/ReadyTurnView";
import { ActiveTurnView } from "@/components/ActiveTurnView";
import { ReviewTurnView } from "@/components/ReviewTurnView";
import { VictoryView } from "@/components/VictoryView";

const STORAGE_KEY = "alias_local_setup_v1";

interface SavedLocalSetup {
  teams: Array<{ id: string; name: string; colorIndex: number }>;
  players: Array<{ id: string; name: string; teamId: string }>;
  settings: RoomSettings;
  nextTeamSeq: number;
}

function makeDefaultTeams(): Team[] {
  return [
    {
      id: "team-1",
      name: TEAM_PALETTE[0].defaultNameRu,
      colorIndex: 0,
      score: 0,
      turnsPlayed: 0,
      totalScored: 0,
      totalSkipped: 0,
      explainerCursor: 0,
    },
    {
      id: "team-2",
      name: TEAM_PALETTE[1].defaultNameRu,
      colorIndex: 1,
      score: 0,
      turnsPlayed: 0,
      totalScored: 0,
      totalSkipped: 0,
      explainerCursor: 0,
    },
  ];
}

function createTurnState(
  teams: Team[],
  players: Player[],
  round: number,
  teamId: string
): TurnState {
  const team = teams.find((tm) => tm.id === teamId);
  const members = players.filter((p) => p.teamId === teamId);
  const cursor = team ? team.explainerCursor : 0;
  const explainer = members.length > 0 ? members[cursor % members.length] : players[0];

  return {
    round,
    teamId,
    explainerId: explainer?.id ?? "",
    startedAt: null,
    turnEndsAt: null,
    currentWord: null,
    words: [],
    scoredCount: 0,
    skippedCount: 0,
  };
}

function makeLocalId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function LocalPage() {
  const { t } = useI18n();

  const [hydrated, setHydrated] = useState(false);
  const [phase, setPhase] = useState<RoomPhase>("lobby");
  const [teams, setTeams] = useState<Team[]>(makeDefaultTeams);
  const [players, setPlayers] = useState<Player[]>([]);
  const [settings, setSettings] = useState<RoomSettings>({ ...DEFAULT_SETTINGS });
  const [nextTeamSeq, setNextTeamSeq] = useState(3);
  const [turn, setTurn] = useState<TurnState | null>(null);
  const [winnerTeamId, setWinnerTeamId] = useState<string | null>(null);
  const [completedTurnsInRound, setCompletedTurnsInRound] = useState(0);
  const [activeTeamOrder, setActiveTeamOrder] = useState<string[]>([]);
  const [wordCounts, setWordCounts] = useState<WordCounts>({ ru: 0, en: 0 });
  const [usingFallbackWords, setUsingFallbackWords] = useState(false);
  const [starting, setStarting] = useState(false);

  const deckRef = useRef<WordCard[]>([]);
  const usedIdsRef = useRef<number[]>([]);
  const refillingRef = useRef(false);
  const turnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Hydrate saved teams, player names, and settings
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SavedLocalSetup>;
        if (Array.isArray(parsed.teams) && parsed.teams.length >= MIN_TEAMS) {
          setTeams(
            parsed.teams.slice(0, MAX_TEAMS).map((tm) => ({
              id: tm.id,
              name: tm.name,
              colorIndex: tm.colorIndex,
              score: 0,
              turnsPlayed: 0,
              totalScored: 0,
              totalSkipped: 0,
              explainerCursor: 0,
            }))
          );
        }
        if (Array.isArray(parsed.players)) {
          const validPlayers = parsed.players.slice(0, MAX_PLAYERS).map((p, idx) => ({
            id: p.id,
            name: p.name,
            teamId: p.teamId,
            isHost: idx === 0,
            connected: true,
            joinedAt: idx,
          }));
          setPlayers(validPlayers);
        }
        if (parsed.settings) {
          setSettings(clampSettings(DEFAULT_SETTINGS, parsed.settings));
        }
        if (typeof parsed.nextTeamSeq === "number" && parsed.nextTeamSeq >= 3) {
          setNextTeamSeq(parsed.nextTeamSeq);
        }
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);

    fetchHealth().then((res) => {
      if (res?.words) setWordCounts(res.words);
    });
  }, []);

  // Persist setup changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: SavedLocalSetup = {
        teams: teams.map(({ id, name, colorIndex }) => ({ id, name, colorIndex })),
        players: players.map(({ id, name, teamId }) => ({ id, name, teamId })),
        settings,
        nextTeamSeq,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }, [hydrated, teams, players, settings, nextTeamSeq]);

  // Turn countdown timeout (mirrors Durable Object alarm locally)
  useEffect(() => {
    if (turnTimerRef.current) {
      clearTimeout(turnTimerRef.current);
      turnTimerRef.current = null;
    }
    if (phase !== "playing" || !turn?.turnEndsAt) return;

    const delay = Math.max(0, turn.turnEndsAt - Date.now());
    turnTimerRef.current = setTimeout(() => {
      setPhase("review");
      setTurn((prev) => (prev ? { ...prev, currentWord: null } : null));
    }, delay);

    return () => {
      if (turnTimerRef.current) {
        clearTimeout(turnTimerRef.current);
        turnTimerRef.current = null;
      }
    };
  }, [phase, turn?.turnEndsAt]);

  const refillDeckIfNeeded = useCallback(
    async (minSize: number, forceLang?: RoomSettings["wordLanguage"], forceDiff?: RoomSettings["difficulty"]) => {
      if (refillingRef.current || deckRef.current.length >= minSize) return;
      refillingRef.current = true;
      try {
        const res = await fetchWordsBatch({
          lang: forceLang ?? settings.wordLanguage,
          difficulty: forceDiff ?? settings.difficulty,
          count: 150,
          excludeIds: usedIdsRef.current,
        });
        setUsingFallbackWords(res.usedFallback);
        const existing = new Set(deckRef.current.map((w) => w.id));
        for (const card of res.words) {
          if (!existing.has(card.id)) {
            deckRef.current.push(card);
            existing.add(card.id);
          }
        }
        if (usedIdsRef.current.length > 5000) {
          usedIdsRef.current = usedIdsRef.current.slice(-2500);
        }
      } finally {
        refillingRef.current = false;
      }
    },
    [settings.wordLanguage, settings.difficulty]
  );

  const popWord = useCallback((): WordCard | null => {
    const card = deckRef.current.shift() ?? null;
    if (card) usedIdsRef.current.push(card.id);
    if (deckRef.current.length < 25) {
      void refillDeckIfNeeded(60);
    }
    return card;
  }, [refillDeckIfNeeded]);

  // Setup handlers
  const handleAddPlayer = (teamId: string, name: string) => {
    if (players.length >= MAX_PLAYERS) return;
    setPlayers((prev) => [
      ...prev,
      {
        id: makeLocalId("lp"),
        name,
        teamId,
        isHost: prev.length === 0,
        connected: true,
        joinedAt: Date.now(),
      },
    ]);
  };

  const handleRemovePlayer = (playerId: string) => {
    setPlayers((prev) => {
      const next = prev.filter((p) => p.id !== playerId);
      return next.map((p, idx) => ({ ...p, isHost: idx === 0 }));
    });
  };

  const handleMovePlayer = (playerId: string) => {
    if (teams.length < 2) return;
    setPlayers((prev) =>
      prev.map((p) => {
        if (p.id !== playerId) return p;
        const idx = teams.findIndex((tm) => tm.id === p.teamId);
        const nextTeam = teams[(idx + 1) % teams.length];
        return { ...p, teamId: nextTeam.id };
      })
    );
  };

  const handleAddTeam = () => {
    if (teams.length >= MAX_TEAMS) return;
    const usedColors = new Set(teams.map((tm) => tm.colorIndex));
    let colorIndex = 0;
    for (let i = 0; i < TEAM_PALETTE.length; i++) {
      if (!usedColors.has(i)) {
        colorIndex = i;
        break;
      }
    }
    const palette = TEAM_PALETTE[colorIndex];
    setTeams((prev) => [
      ...prev,
      {
        id: `team-${nextTeamSeq}`,
        name: settings.wordLanguage === "en" ? palette.defaultNameEn : palette.defaultNameRu,
        colorIndex,
        score: 0,
        turnsPlayed: 0,
        totalScored: 0,
        totalSkipped: 0,
        explainerCursor: 0,
      },
    ]);
    setNextTeamSeq((n) => n + 1);
  };

  const handleRemoveTeam = (teamId: string) => {
    if (teams.length <= MIN_TEAMS) return;
    const remaining = teams.filter((tm) => tm.id !== teamId);
    const fallback = remaining[0];
    setTeams(remaining);
    setPlayers((prev) =>
      prev.map((p) => (p.teamId === teamId ? { ...p, teamId: fallback.id } : p))
    );
  };

  const handleRenameTeam = (teamId: string, name: string) => {
    setTeams((prev) =>
      prev.map((tm) => (tm.id === teamId ? { ...tm, name } : tm))
    );
  };

  const handleUpdateSettings = (patch: Partial<RoomSettings>) => {
    setSettings((prev) => clampSettings(prev, patch));
  };

  const handleStartGame = async () => {
    const validation = validateCanStart(teams, players);
    if (!validation.ok) return;

    setStarting(true);
    const resetTeams = teams.map((tm) => ({
      ...tm,
      score: 0,
      turnsPlayed: 0,
      totalScored: 0,
      totalSkipped: 0,
      explainerCursor: 0,
    }));

    deckRef.current = [];
    usedIdsRef.current = [];
    await refillDeckIfNeeded(60, settings.wordLanguage, settings.difficulty);

    setTeams(resetTeams);
    setActiveTeamOrder(validation.activeTeamIds);
    setCompletedTurnsInRound(0);
    setWinnerTeamId(null);
    setTurn(createTurnState(resetTeams, players, 1, validation.activeTeamIds[0]));
    setPhase("ready");
    setStarting(false);
  };

  // Unified message dispatcher so we reuse Ready/Active/Review/Victory views unchanged
  const send = useCallback(
    (msg: ClientMessage) => {
      switch (msg.type) {
        case "start_turn": {
          if (phase !== "ready" || !turn) return;
          const now = Date.now();
          const endsAt = now + settings.turnDurationSec * 1000;
          const firstWord = popWord();
          setTurn({
            ...turn,
            startedAt: now,
            turnEndsAt: endsAt,
            currentWord: firstWord,
            words: [],
            scoredCount: 0,
            skippedCount: 0,
          });
          setPhase("playing");
          break;
        }
        case "word_action": {
          if (phase !== "playing" || !turn) return;
          if (turn.turnEndsAt && Date.now() >= turn.turnEndsAt) {
            setPhase("review");
            setTurn({ ...turn, currentWord: null });
            return;
          }
          const current = turn.currentWord;
          if (!current || current.id !== msg.wordId) return;

          const nextWords = [
            ...turn.words,
            { wordId: current.id, word: current.word, status: msg.status },
          ];
          const counts = calculateTurnCounts(nextWords);
          const nextCard = popWord();
          setTurn({
            ...turn,
            words: nextWords,
            scoredCount: counts.scoredCount,
            skippedCount: counts.skippedCount,
            currentWord: nextCard,
          });
          break;
        }
        case "toggle_review_word": {
          if (phase !== "review" || !turn) return;
          if (msg.index < 0 || msg.index >= turn.words.length) return;
          const nextWords = turn.words.map((entry, idx) =>
            idx === msg.index
              ? {
                  ...entry,
                  status: entry.status === "scored" ? ("skipped" as const) : ("scored" as const),
                }
              : entry
          );
          const counts = calculateTurnCounts(nextWords);
          setTurn({
            ...turn,
            words: nextWords,
            scoredCount: counts.scoredCount,
            skippedCount: counts.skippedCount,
          });
          break;
        }
        case "confirm_turn": {
          if (phase !== "review" || !turn) return;
          const counts = calculateTurnCounts(turn.words);
          const delta = calculateTurnDelta(turn.words, settings.skipPenalty);
          const updatedTeams = teams.map((tm) =>
            tm.id === turn.teamId
              ? {
                  ...tm,
                  score: tm.score + delta,
                  turnsPlayed: tm.turnsPlayed + 1,
                  totalScored: tm.totalScored + counts.scoredCount,
                  totalSkipped: tm.totalSkipped + counts.skippedCount,
                  explainerCursor: tm.explainerCursor + 1,
                }
              : tm
          );

          const nextCompleted = completedTurnsInRound + 1;
          const completedFullRound = nextCompleted >= activeTeamOrder.length;

          if (completedFullRound) {
            const activeTeams = updatedTeams.filter((tm) =>
              activeTeamOrder.includes(tm.id)
            );
            const evaluation = evaluateWinner(activeTeams, settings.targetScore, true);
            if (evaluation.finished && evaluation.winnerTeamId) {
              setTeams(updatedTeams);
              setWinnerTeamId(evaluation.winnerTeamId);
              setPhase("finished");
              return;
            }
          }

          const nextRound = completedFullRound ? turn.round + 1 : turn.round;
          const nextIdx = completedFullRound ? 0 : nextCompleted;
          const nextTeamId = activeTeamOrder[nextIdx];

          setTeams(updatedTeams);
          setCompletedTurnsInRound(nextIdx);
          setTurn(createTurnState(updatedTeams, players, nextRound, nextTeamId));
          setPhase("ready");
          break;
        }
        case "play_again": {
          setPhase("lobby");
          setTurn(null);
          setWinnerTeamId(null);
          setCompletedTurnsInRound(0);
          setActiveTeamOrder([]);
          break;
        }
        default:
          break;
      }
    },
    [
      phase,
      turn,
      settings,
      teams,
      players,
      completedTurnsInRound,
      activeTeamOrder,
      popWord,
    ]
  );

  // Build a PublicRoomState shape so existing game view components work seamlessly
  const explainer = turn ? players.find((p) => p.id === turn.explainerId) : null;
  const localRoomState: PublicRoomState = {
    code: "LOCAL",
    phase,
    settings,
    players,
    teams,
    turn,
    winnerTeamId,
    completedTurnsInRound,
    activeTeamOrder,
    youPlayerId:
      phase === "finished"
        ? (players[0]?.id ?? null)
        : (turn?.explainerId ?? players[0]?.id ?? null),
    usingFallbackWords,
    wordCounts,
    hasSinglePlayerTeamWarning: validateCanStart(teams, players).hasSinglePlayerTeamWarning,
  };

  if (!hydrated) return null;

  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-zinc-400 transition hover:text-zinc-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.backHome}
          </Link>
          {phase !== "lobby" && (
            <button
              type="button"
              onClick={() => send({ type: "play_again" })}
              className="text-zinc-400 underline-offset-2 transition hover:text-zinc-100 hover:underline"
            >
              {t.localEditSetup}
            </button>
          )}
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-3 py-1 text-xs font-normal tracking-wide text-zinc-200">
          <Smartphone className="h-3.5 w-3.5" />
          {t.localBadge}
        </span>
      </div>

      {usingFallbackWords && phase !== "lobby" && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-white/20 bg-white/[0.05] p-3 text-sm text-zinc-300 backdrop-blur-md">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-zinc-300" />
          <span>{t.localOfflineDeckNote}</span>
        </div>
      )}

      {phase === "lobby" ? (
        <LocalSetupView
          teams={teams}
          players={players}
          settings={settings}
          wordCounts={wordCounts}
          starting={starting}
          onAddPlayer={handleAddPlayer}
          onRemovePlayer={handleRemovePlayer}
          onMovePlayer={handleMovePlayer}
          onAddTeam={handleAddTeam}
          onRemoveTeam={handleRemoveTeam}
          onRenameTeam={handleRenameTeam}
          onUpdateSettings={handleUpdateSettings}
          onStartGame={() => void handleStartGame()}
        />
      ) : phase === "ready" ? (
        <div className="space-y-4">
          {explainer && (
            <div className="mx-auto flex max-w-2xl items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/[0.08] px-4 py-2.5 text-base font-normal text-zinc-200 backdrop-blur-md">
              <Smartphone className="h-4 w-4 shrink-0 text-zinc-200" />
              <span>
                {t.localPassDeviceLabel}:{" "}
                <span className="text-white">{explainer.name}</span>
              </span>
            </div>
          )}
          <ReadyTurnView state={localRoomState} send={send} />
        </div>
      ) : phase === "playing" ? (
        <ActiveTurnView state={localRoomState} clockOffsetMs={0} send={send} />
      ) : phase === "review" ? (
        <ReviewTurnView state={localRoomState} send={send} />
      ) : (
        <VictoryView state={localRoomState} send={send} />
      )}
    </div>
  );
}
