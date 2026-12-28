import {
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  TARGET_SCORE_MAX,
  TARGET_SCORE_MIN,
  TURN_DURATION_MAX,
  TURN_DURATION_MIN,
} from "./constants.js";
import type {
  Player,
  RoomSettings,
  SkipPenalty,
  Team,
  TurnWordEntry,
  WordDifficulty,
  WordLanguage,
} from "./types.js";

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

const VALID_LANGS: readonly WordLanguage[] = ["ru", "en"];
const VALID_DIFFS: readonly WordDifficulty[] = ["all", "easy", "medium", "hard"];

export function clampSettings(
  current: RoomSettings,
  patch: Partial<RoomSettings>
): RoomSettings {
  const skipPenalty: SkipPenalty =
    patch.skipPenalty === 0 || patch.skipPenalty === -1
      ? patch.skipPenalty
      : current.skipPenalty;

  const wordLanguage: WordLanguage =
    patch.wordLanguage && VALID_LANGS.includes(patch.wordLanguage)
      ? patch.wordLanguage
      : current.wordLanguage;

  const difficulty: WordDifficulty =
    patch.difficulty && VALID_DIFFS.includes(patch.difficulty)
      ? patch.difficulty
      : current.difficulty;

  return {
    turnDurationSec: clampInt(
      patch.turnDurationSec,
      TURN_DURATION_MIN,
      TURN_DURATION_MAX,
      current.turnDurationSec
    ),
    targetScore: clampInt(
      patch.targetScore,
      TARGET_SCORE_MIN,
      TARGET_SCORE_MAX,
      current.targetScore
    ),
    skipPenalty,
    wordLanguage,
    difficulty,
  };
}

export function calculateTurnCounts(words: readonly TurnWordEntry[]): {
  scoredCount: number;
  skippedCount: number;
} {
  let scoredCount = 0;
  let skippedCount = 0;
  for (const w of words) {
    if (w.status === "scored") scoredCount += 1;
    else skippedCount += 1;
  }
  return { scoredCount, skippedCount };
}

export function calculateTurnDelta(
  words: readonly TurnWordEntry[],
  skipPenalty: SkipPenalty
): number {
  const { scoredCount, skippedCount } = calculateTurnCounts(words);
  return scoredCount + skippedCount * skipPenalty;
}

export interface WinnerEvaluation {
  finished: boolean;
  winnerTeamId: string | null;
  tiebreakerRound: boolean;
}

/**
 * Fair full-round winner evaluation:
 * - Only ends the game when all active teams have completed the round equally.
 * - A team wins if its score >= targetScore and it strictly leads all other teams.
 * - If two or more teams tie for the highest score (>= targetScore), play continues with another round.
 */
export function evaluateWinner(
  teams: readonly Team[],
  targetScore: number,
  completedFullRound: boolean
): WinnerEvaluation {
  if (!completedFullRound || teams.length === 0) {
    return { finished: false, winnerTeamId: null, tiebreakerRound: false };
  }

  let maxScore = -Infinity;
  for (const team of teams) {
    if (team.score > maxScore) maxScore = team.score;
  }

  if (maxScore < targetScore) {
    return { finished: false, winnerTeamId: null, tiebreakerRound: false };
  }

  const leaders = teams.filter((t) => t.score === maxScore);
  if (leaders.length === 1) {
    return { finished: true, winnerTeamId: leaders[0].id, tiebreakerRound: false };
  }

  return { finished: false, winnerTeamId: null, tiebreakerRound: true };
}

export function generateRoomCode(rng: () => number = Math.random): string {
  let code = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    const idx = Math.floor(rng() * ROOM_CODE_ALPHABET.length);
    code += ROOM_CODE_ALPHABET[idx];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidRoomCode(code: string): boolean {
  if (code.length !== ROOM_CODE_LENGTH) return false;
  for (const ch of code) {
    if (!ROOM_CODE_ALPHABET.includes(ch)) return false;
  }
  return true;
}

export interface StartValidation {
  ok: boolean;
  reason?: "NOT_ENOUGH_TEAMS";
  activeTeamIds: string[];
  hasSinglePlayerTeamWarning: boolean;
}

export function validateCanStart(
  teams: readonly Team[],
  players: readonly Player[]
): StartValidation {
  const counts = new Map<string, number>();
  for (const team of teams) {
    counts.set(team.id, 0);
  }
  for (const player of players) {
    if (counts.has(player.teamId)) {
      counts.set(player.teamId, (counts.get(player.teamId) ?? 0) + 1);
    }
  }

  const activeTeamIds = teams
    .filter((t) => (counts.get(t.id) ?? 0) >= 1)
    .map((t) => t.id);

  const hasSinglePlayerTeamWarning = activeTeamIds.some(
    (id) => (counts.get(id) ?? 0) === 1
  );

  if (activeTeamIds.length < 2) {
    return {
      ok: false,
      reason: "NOT_ENOUGH_TEAMS",
      activeTeamIds,
      hasSinglePlayerTeamWarning,
    };
  }

  return {
    ok: true,
    activeTeamIds,
    hasSinglePlayerTeamWarning,
  };
}

export function sanitizeDisplayName(raw: string, maxLen: number): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, maxLen);
}
