import {
  DEFAULT_SETTINGS,
  TEAM_PALETTE,
  validateCanStart,
  type Player,
  type PublicRoomState,
  type RoomPhase,
  type RoomSettings,
  type Team,
  type TurnState,
  type WordCard,
  type WordCounts,
} from "@alias/shared";

export interface StoredPlayer extends Player {
  sessionToken: string;
}

export interface StoredRoomState {
  initialized: boolean;
  code: string;
  phase: RoomPhase;
  settings: RoomSettings;
  players: StoredPlayer[];
  teams: Team[];
  turn: TurnState | null;
  winnerTeamId: string | null;
  completedTurnsInRound: number;
  activeTeamOrder: string[];
  deck: WordCard[];
  usedWordIds: number[];
  deckLang: "ru" | "en";
  deckDifficulty: RoomSettings["difficulty"];
  usingFallbackWords: boolean;
  wordCounts: WordCounts;
  nextTeamSeq: number;
}

export function buildPublicState(
  state: StoredRoomState,
  viewerPlayerId: string | null
): PublicRoomState {
  const players: Player[] = state.players.map(({ sessionToken: _token, ...p }) => p);

  let turn: TurnState | null = null;
  if (state.turn) {
    const canSeeWord =
      state.phase === "playing" &&
      viewerPlayerId !== null &&
      state.turn.explainerId === viewerPlayerId;
    turn = {
      ...state.turn,
      currentWord: canSeeWord ? state.turn.currentWord : null,
    };
  }

  const startCheck = validateCanStart(state.teams, players);

  return {
    code: state.code,
    phase: state.phase,
    settings: state.settings,
    players,
    teams: state.teams,
    turn,
    winnerTeamId: state.winnerTeamId,
    completedTurnsInRound: state.completedTurnsInRound,
    activeTeamOrder: state.activeTeamOrder,
    youPlayerId: viewerPlayerId,
    usingFallbackWords: state.usingFallbackWords,
    wordCounts: state.wordCounts,
    hasSinglePlayerTeamWarning: startCheck.hasSinglePlayerTeamWarning,
  };
}

export function createInitialTeams(): Team[] {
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

export function createEmptyState(code: string): StoredRoomState {
  return {
    initialized: false,
    code,
    phase: "lobby",
    settings: { ...DEFAULT_SETTINGS },
    players: [],
    teams: createInitialTeams(),
    turn: null,
    winnerTeamId: null,
    completedTurnsInRound: 0,
    activeTeamOrder: [],
    deck: [],
    usedWordIds: [],
    deckLang: DEFAULT_SETTINGS.wordLanguage,
    deckDifficulty: DEFAULT_SETTINGS.difficulty,
    usingFallbackWords: false,
    wordCounts: { ru: 0, en: 0 },
    nextTeamSeq: 3,
  };
}
