export type WordLanguage = "ru" | "en";
export type WordDifficulty = "all" | "easy" | "medium" | "hard";
export type SkipPenalty = 0 | -1;
export type RoomPhase = "lobby" | "ready" | "playing" | "review" | "finished";
export type WordStatus = "scored" | "skipped";

export interface RoomSettings {
  turnDurationSec: number;
  targetScore: number;
  skipPenalty: SkipPenalty;
  wordLanguage: WordLanguage;
  difficulty: WordDifficulty;
}

export interface Player {
  id: string;
  name: string;
  teamId: string;
  isHost: boolean;
  connected: boolean;
  joinedAt: number;
}

export interface Team {
  id: string;
  name: string;
  colorIndex: number;
  score: number;
  turnsPlayed: number;
  totalScored: number;
  totalSkipped: number;
  explainerCursor: number;
}

export interface WordCard {
  id: number;
  word: string;
  difficulty: 1 | 2 | 3;
}

export interface TurnWordEntry {
  wordId: number;
  word: string;
  status: WordStatus;
}

export interface TurnState {
  round: number;
  teamId: string;
  explainerId: string;
  startedAt: number | null;
  turnEndsAt: number | null;
  currentWord: WordCard | null;
  words: TurnWordEntry[];
  scoredCount: number;
  skippedCount: number;
}

export interface WordCounts {
  ru: number;
  en: number;
}

export interface PublicRoomState {
  code: string;
  phase: RoomPhase;
  settings: RoomSettings;
  players: Player[];
  teams: Team[];
  turn: TurnState | null;
  winnerTeamId: string | null;
  completedTurnsInRound: number;
  activeTeamOrder: string[];
  youPlayerId: string | null;
  usingFallbackWords: boolean;
  wordCounts: WordCounts;
  hasSinglePlayerTeamWarning: boolean;
}

export interface RoomInfo {
  exists: boolean;
  code: string;
  playerCount: number;
  maxPlayers: number;
  phase: RoomPhase;
  wordLanguage: WordLanguage;
}
