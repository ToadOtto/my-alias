import type { RoomSettings } from "./types.js";

export const MAX_PLAYERS = 8;
export const MIN_TEAMS = 2;
export const MAX_TEAMS = 4;

export const TURN_DURATION_MIN = 15;
export const TURN_DURATION_MAX = 180;
export const DEFAULT_TURN_DURATION = 60;
export const TURN_DURATION_PRESETS = [30, 60, 90, 120] as const;

export const TARGET_SCORE_MIN = 10;
export const TARGET_SCORE_MAX = 200;
export const DEFAULT_TARGET_SCORE = 50;
export const TARGET_SCORE_PRESETS = [30, 50, 75, 100] as const;

export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_LENGTH = 4;

export const DEFAULT_SETTINGS: RoomSettings = {
  turnDurationSec: DEFAULT_TURN_DURATION,
  targetScore: DEFAULT_TARGET_SCORE,
  skipPenalty: -1,
  wordLanguage: "ru",
  difficulty: "all",
};

export interface TeamPaletteItem {
  id: string;
  hex: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  badgeClass: string;
  barClass: string;
  defaultNameRu: string;
  defaultNameEn: string;
}

export const TEAM_PALETTE: readonly TeamPaletteItem[] = [
  {
    id: "indigo",
    hex: "#6366f1",
    bgClass: "bg-indigo-500/15",
    borderClass: "border-indigo-400/50",
    textClass: "text-indigo-300",
    badgeClass: "bg-indigo-500/25 text-indigo-200",
    barClass: "bg-indigo-500",
    defaultNameRu: "Индиго",
    defaultNameEn: "Indigo",
  },
  {
    id: "emerald",
    hex: "#10b981",
    bgClass: "bg-emerald-500/15",
    borderClass: "border-emerald-400/50",
    textClass: "text-emerald-300",
    badgeClass: "bg-emerald-500/25 text-emerald-200",
    barClass: "bg-emerald-500",
    defaultNameRu: "Изумруд",
    defaultNameEn: "Emerald",
  },
  {
    id: "amber",
    hex: "#f59e0b",
    bgClass: "bg-amber-500/15",
    borderClass: "border-amber-400/50",
    textClass: "text-amber-300",
    badgeClass: "bg-amber-500/25 text-amber-200",
    barClass: "bg-amber-500",
    defaultNameRu: "Янтарь",
    defaultNameEn: "Amber",
  },
  {
    id: "rose",
    hex: "#f43f5e",
    bgClass: "bg-rose-500/15",
    borderClass: "border-rose-400/50",
    textClass: "text-rose-300",
    badgeClass: "bg-rose-500/25 text-rose-200",
    barClass: "bg-rose-500",
    defaultNameRu: "Рубин",
    defaultNameEn: "Ruby",
  },
] as const;

export const MAX_NAME_LENGTH = 20;
export const MAX_TEAM_NAME_LENGTH = 24;
