import type { Dictionary } from "./ru";

export const en: Dictionary = {
  appName: "My Alias",
  tagline: "Online team party game for up to 8 players",
  homeSubtitle:
    "Host a room lobby, share a code or invite link, and race the clock explaining words in English or Russian.",
  yourName: "Your name",
  namePlaceholder: "e.g. Alex",
  createRoom: "Create Room",
  creating: "Creating...",
  orJoin: "or join with a code",
  roomCodePlaceholder: "ABCD",
  joinRoom: "Join",
  localModeButton: "Local Mode (1 device)",
  localModeSubtitle: "Pass & play on one screen, no room code",
  localBadge: "Local",
  localSetupTitle: "Local Pass & Play",
  localSetupSubtitle:
    "Add players to teams (up to 8) and pass the device each turn.",
  localAddPlayerPlaceholder: "Player name",
  localAddPlayerBtn: "Add",
  localMovePlayer: "Move to next team",
  localRemovePlayer: "Remove player",
  localMaxPlayersReached: "Maximum 8 players reached",
  localPassDeviceLabel: "Pass the device to",
  localLoadingWords: "Loading words...",
  localEditSetup: "Back to setup",
  localOfflineDeckNote:
    "Using built-in offline mini deck (40 words) because the word server is unreachable.",
  invalidCode: "Enter a 4-character room code",
  enterNameError: "Please enter your name first",
  serverOffline: "Room server is unreachable. Check that the Cloudflare Worker is running.",
  wordsReadyBadge: "Dictionary",
  wordsCountUnit: "words",
  rulesTitle: "How to play",
  rules: [
    "Up to 8 players split into 2–4 teams.",
    "One player explains words without using root words while teammates guess.",
    "Correct scores +1 point; Skip gives 0 or −1 based on room settings.",
    "Review and toggle accidental taps before passing the turn.",
  ],

  // Navbar
  soundOn: "Sound on",
  soundOff: "Sound off",
  connected: "Online",
  connecting: "Connecting...",
  disconnected: "Offline",

  // Lobby
  roomCode: "Room code",
  copyLink: "Copy invite link",
  copied: "Copied!",
  playersCount: "Players",
  teamsTitle: "Teams",
  addTeam: "Add team",
  removeTeam: "Remove",
  joinTeam: "Join team",
  yourTeam: "You are here",
  hostBadge: "Host",
  offlineBadge: "offline",
  emptyTeam: "No players yet",
  kickPlayer: "Kick",
  settingsTitle: "Room settings",
  hostEditsHint: "Host controls",
  turnDuration: "Turn duration",
  secondsShort: "sec",
  targetScore: "Points to win",
  skipPenalty: "Skip penalty",
  skipPenaltyMinusOne: "−1 point",
  skipPenaltyZero: "0 (no penalty)",
  wordLanguage: "Dictionary language",
  wordLangRu: "Русский",
  wordLangEn: "English",
  difficulty: "Word difficulty",
  diffAll: "All",
  diffEasy: "Easy",
  diffMedium: "Medium",
  diffHard: "Hard",
  startGame: "Start Game",
  waitingHostStart: "Waiting for the host to start the game...",
  needTwoTeams: "At least 2 teams need players to start",
  singlePlayerWarning:
    "A team currently has only 1 player. Classic Alias needs 2+, but you can still play or test this way.",
  fallbackWordsWarning:
    "Using built-in mini dictionary (40 words). Seed Cloudflare D1 with npm run words:seed:local (see docs/WORDS_DATABASE_GUIDE.md).",

  // Scoreboard
  roundLabel: "Round",
  targetLabel: "Target",
  pointsShort: "pts",

  // Ready turn
  turnUpNext: "Up next",
  explainerLabel: "Explaining",
  guessersLabel: "Guessing",
  youExplainTitle: "You are explaining!",
  youExplainHint:
    "Start the turn when your team is ready. Avoid saying the word or its cognates.",
  startTurn: "Start Turn",
  waitingForExplainer: "Waiting for the explainer to start the turn...",

  // Active turn
  timeLeft: "Time left",
  skipButton: "Skip",
  correctButton: "Correct",
  hotkeysHint: "Keys: ← / A — Skip, → / D / Space — Correct",
  scoredLabel: "Correct",
  skippedLabel: "Skip",
  youGuessTitle: "Your team is guessing!",
  youGuessHint: "Listen to your teammate and shout out answers! The word is hidden.",
  opponentTurnTitle: "Opponents' turn",
  opponentTurnHint: "Keep an eye on the clock and fair play.",
  wordsPlayedLabel: "Words played",

  // Review turn
  reviewTitle: "Turn review",
  reviewSubtitleEditable:
    "Click any word to fix an accidental Skip or Correct tap.",
  reviewSubtitleReadonly:
    "The explainer or host is reviewing the words before confirming points.",
  noWordsPlayed: "No words were played this turn.",
  turnTotalDelta: "Turn total",
  confirmTurn: "Confirm & Next Turn",
  waitingConfirm: "Waiting for confirmation...",

  // Victory
  victoryTitle: "Victory!",
  playAgain: "Play Again",
  waitingHostRematch: "Waiting for the host to start a new game...",
  statGuessed: "Guessed",
  statSkipped: "Skipped",
  statTurns: "Turns",
  statAccuracy: "Accuracy",

  // Join prompt
  joinRoomTitle: "Join room",
  roomNotFound: "Room is empty or new — you will join as the host.",
  roomFullError: "This room already has the maximum of 8 players.",
  enterAndJoin: "Join Game",
  backHome: "Back home",

  // Errors
  errors: {
    ROOM_FULL: "Room is full (maximum 8 players).",
    NOT_HOST: "Only the host can perform this action.",
    NOT_EXPLAINER: "Only the current explainer can do this.",
    INVALID_PHASE: "Action is not allowed in the current game phase.",
    NOT_ENOUGH_TEAMS: "At least 2 teams must have players to start.",
    KICKED: "You were removed by the host.",
    MAX_TEAMS: "Maximum 4 teams allowed.",
    MIN_TEAMS: "At least 2 teams are required.",
    INVALID_NAME: "Please enter a valid name.",
    FORBIDDEN: "You do not have permission for that action.",
  },
};
