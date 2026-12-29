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
  skipPenalty: 0,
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
    id: "ivory",
    hex: "#fafafa",
    bgClass: "bg-white/[0.08]",
    borderClass: "border-white/45",
    textClass: "text-zinc-50",
    badgeClass: "bg-zinc-100 text-zinc-950",
    barClass: "bg-zinc-100",
    defaultNameRu: "Белые",
    defaultNameEn: "Ivory",
  },
  {
    id: "silver",
    hex: "#d4d4d8",
    bgClass: "bg-zinc-200/[0.06]",
    borderClass: "border-zinc-300/35",
    textClass: "text-zinc-200",
    badgeClass: "bg-zinc-300/20 text-zinc-100",
    barClass: "bg-zinc-300",
    defaultNameRu: "Серебро",
    defaultNameEn: "Silver",
  },
  {
    id: "graphite",
    hex: "#a1a1aa",
    bgClass: "bg-zinc-400/[0.05]",
    borderClass: "border-zinc-400/30",
    textClass: "text-zinc-300",
    badgeClass: "bg-zinc-400/20 text-zinc-200",
    barClass: "bg-zinc-400",
    defaultNameRu: "Графит",
    defaultNameEn: "Graphite",
  },
  {
    id: "obsidian",
    hex: "#71717a",
    bgClass: "bg-zinc-500/[0.06]",
    borderClass: "border-zinc-500/35",
    textClass: "text-zinc-400",
    badgeClass: "bg-zinc-600/25 text-zinc-200",
    barClass: "bg-zinc-500",
    defaultNameRu: "Обсидиан",
    defaultNameEn: "Obsidian",
  },
] as const;

export const MAX_NAME_LENGTH = 20;
export const MAX_TEAM_NAME_LENGTH = 24;
