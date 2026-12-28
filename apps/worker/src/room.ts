import { DurableObject } from "cloudflare:workers";
import {
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  MAX_TEAMS,
  MAX_TEAM_NAME_LENGTH,
  MIN_TEAMS,
  TEAM_PALETTE,
  calculateTurnCounts,
  calculateTurnDelta,
  clampSettings,
  evaluateWinner,
  sanitizeDisplayName,
  validateCanStart,
  type ClientMessage,
  type RoomInfo,
  type RoomSettings,
  type ServerMessage,
  type Team,
  type TurnState,
  type WordCard,
  type WordStatus,
} from "@alias/shared";
import {
  buildPublicState,
  createEmptyState,
  type StoredPlayer,
  type StoredRoomState,
} from "./state.js";
import { fetchWordBatch, getWordCounts } from "./words.js";

export interface Env {
  ALIAS_ROOMS: DurableObjectNamespace<AliasRoom>;
  DB: D1Database;
  ALLOWED_ORIGINS?: string;
}

interface SocketAttachment {
  playerId: string | null;
}

function randomId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

export class AliasRoom extends DurableObject<Env> {
  private cachedState: StoredRoomState | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS room_kv (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        )
      `);
    });
  }

  private loadState(): StoredRoomState {
    if (this.cachedState) return this.cachedState;
    const rows = this.ctx.storage.sql
      .exec<{ value: string }>("SELECT value FROM room_kv WHERE key = 'state'")
      .toArray();
    if (rows.length > 0) {
      const parsed = JSON.parse(rows[0].value) as StoredRoomState;
      this.cachedState = parsed;
      return parsed;
    }
    const fresh = createEmptyState("");
    this.cachedState = fresh;
    return fresh;
  }

  private saveState(state: StoredRoomState): void {
    this.cachedState = state;
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO room_kv (key, value) VALUES ('state', ?)",
      JSON.stringify(state)
    );
  }

  async initRoom(code: string): Promise<RoomInfo> {
    const state = this.loadState();
    if (!state.initialized) {
      state.initialized = true;
      state.code = code;
      state.wordCounts = await getWordCounts(this.env.DB);
      this.saveState(state);
    }
    return this.getRoomInfo();
  }

  async getRoomInfo(): Promise<RoomInfo> {
    const state = this.loadState();
    return {
      exists: state.initialized || state.players.length > 0,
      code: state.code,
      playerCount: state.players.length,
      maxPlayers: MAX_PLAYERS,
      phase: state.phase,
      wordLanguage: state.settings.wordLanguage,
    };
  }

  async fetch(request: Request): Promise<Response> {
    const upgradeHeader = request.headers.get("Upgrade");
    if (!upgradeHeader || upgradeHeader.toLowerCase() !== "websocket") {
      return new Response("Expected Upgrade: websocket", { status: 426 });
    }

    const url = new URL(request.url);
    const code = url.searchParams.get("code") ?? "";
    const state = this.loadState();
    if (!state.initialized && code) {
      state.initialized = true;
      state.code = code;
      state.wordCounts = await getWordCounts(this.env.DB);
      this.saveState(state);
    }

    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ playerId: null } satisfies SocketAttachment);

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== "string") return;

    let msg: ClientMessage;
    try {
      msg = JSON.parse(message) as ClientMessage;
    } catch {
      this.sendTo(ws, { type: "error", code: "INVALID_JSON", message: "Invalid message format" });
      return;
    }

    if (msg.type === "ping") {
      this.sendTo(ws, { type: "pong", clientTime: msg.clientTime, serverNow: Date.now() });
      return;
    }

    const state = this.loadState();
    const attachment = (ws.deserializeAttachment() as SocketAttachment | null) ?? { playerId: null };
    const senderId = attachment.playerId;

    try {
      switch (msg.type) {
        case "join":
          await this.handleJoin(ws, state, msg.name, msg.sessionToken);
          break;
        case "select_team":
          this.handleSelectTeam(ws, state, senderId, msg.teamId);
          break;
        case "add_team":
          this.handleAddTeam(ws, state, senderId);
          break;
        case "remove_team":
          this.handleRemoveTeam(ws, state, senderId, msg.teamId);
          break;
        case "rename_team":
          this.handleRenameTeam(ws, state, senderId, msg.teamId, msg.name);
          break;
        case "kick_player":
          this.handleKickPlayer(ws, state, senderId, msg.playerId);
          break;
        case "update_settings":
          this.handleUpdateSettings(ws, state, senderId, msg.settings);
          break;
        case "start_game":
          await this.handleStartGame(ws, state, senderId);
          break;
        case "start_turn":
          await this.handleStartTurn(ws, state, senderId);
          break;
        case "word_action":
          await this.handleWordAction(ws, state, senderId, msg.wordId, msg.status);
          break;
        case "toggle_review_word":
          this.handleToggleReviewWord(ws, state, senderId, msg.index);
          break;
        case "confirm_turn":
          this.handleConfirmTurn(ws, state, senderId);
          break;
        case "play_again":
          this.handlePlayAgain(ws, state, senderId);
          break;
        default:
          this.sendTo(ws, { type: "error", code: "UNKNOWN_ACTION", message: "Unknown action" });
      }
    } catch (err) {
      console.error(
        JSON.stringify({ event: "ws_handler_error", code: state.code, error: String(err) })
      );
      this.sendTo(ws, { type: "error", code: "INTERNAL_ERROR", message: "Server error" });
    }
  }

  async webSocketClose(ws: WebSocket, code: number, reason: string): Promise<void> {
    const attachment = (ws.deserializeAttachment() as SocketAttachment | null) ?? { playerId: null };
    if (attachment.playerId) {
      const state = this.loadState();
      const player = state.players.find((p) => p.id === attachment.playerId);
      if (player) {
        // Only mark disconnected if no other socket owns this playerId
        const otherSockets = this.ctx.getWebSockets().filter((s) => {
          if (s === ws) return false;
          const a = s.deserializeAttachment() as SocketAttachment | null;
          return a?.playerId === player.id;
        });
        if (otherSockets.length === 0) {
          player.connected = false;
          this.ensureHost(state);
          this.saveState(state);
          this.broadcastState(state);
        }
      }
    }
    try {
      ws.close(code, reason);
    } catch {
      // Socket already closed
    }
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    await this.webSocketClose(ws, 1011, "WebSocket error");
  }

  async alarm(): Promise<void> {
    const state = this.loadState();
    if (state.phase === "playing" && state.turn) {
      state.phase = "review";
      state.turn.currentWord = null;
      this.saveState(state);
      this.broadcastState(state);
    }
  }

  // ---- Action Handlers ----

  private async handleJoin(
    ws: WebSocket,
    state: StoredRoomState,
    rawName: string,
    sessionToken?: string
  ): Promise<void> {
    // Reconnect by sessionToken
    if (sessionToken) {
      const existing = state.players.find((p) => p.sessionToken === sessionToken);
      if (existing) {
        existing.connected = true;
        const cleanName = sanitizeDisplayName(rawName, MAX_NAME_LENGTH);
        if (cleanName) existing.name = cleanName;
        ws.serializeAttachment({ playerId: existing.id } satisfies SocketAttachment);
        this.ensureHost(state);
        this.saveState(state);
        this.sendTo(ws, {
          type: "session_assigned",
          playerId: existing.id,
          sessionToken: existing.sessionToken,
        });
        this.broadcastState(state);
        return;
      }
    }

    if (state.players.length >= MAX_PLAYERS) {
      this.sendTo(ws, { type: "error", code: "ROOM_FULL", message: "Room is full (max 8 players)" });
      return;
    }

    const name = sanitizeDisplayName(rawName, MAX_NAME_LENGTH);
    if (!name) {
      this.sendTo(ws, { type: "error", code: "INVALID_NAME", message: "Please enter a name" });
      return;
    }

    // Refresh word counts if stale/zero when joining
    if (state.wordCounts.ru === 0 && state.wordCounts.en === 0) {
      state.wordCounts = await getWordCounts(this.env.DB);
    }

    // Assign player to the team with the fewest players
    const targetTeam = this.pickSmallestTeam(state);
    const newPlayer: StoredPlayer = {
      id: randomId("p"),
      name,
      teamId: targetTeam.id,
      isHost: state.players.length === 0,
      connected: true,
      joinedAt: Date.now(),
      sessionToken: randomId("tok"),
    };

    state.players.push(newPlayer);
    this.ensureHost(state);
    ws.serializeAttachment({ playerId: newPlayer.id } satisfies SocketAttachment);
    this.saveState(state);

    this.sendTo(ws, {
      type: "session_assigned",
      playerId: newPlayer.id,
      sessionToken: newPlayer.sessionToken,
    });
    this.broadcastState(state);
  }

  private handleSelectTeam(
    ws: WebSocket,
    state: StoredRoomState,
    senderId: string | null,
    teamId: string
  ): void {
    const player = this.requirePlayer(ws, state, senderId);
    if (!player) return;
    if (state.phase !== "lobby") {
      this.sendTo(ws, { type: "error", code: "INVALID_PHASE", message: "Cannot switch teams mid-game" });
      return;
    }
    if (!state.teams.some((t) => t.id === teamId)) {
      this.sendTo(ws, { type: "error", code: "TEAM_NOT_FOUND", message: "Team not found" });
      return;
    }
    player.teamId = teamId;
    this.saveState(state);
    this.broadcastState(state);
  }

  private handleAddTeam(
    ws: WebSocket,
    state: StoredRoomState,
    senderId: string | null
  ): void {
    if (!this.requireHost(ws, state, senderId)) return;
    if (state.phase !== "lobby") return;
    if (state.teams.length >= MAX_TEAMS) {
      this.sendTo(ws, { type: "error", code: "MAX_TEAMS", message: "Maximum 4 teams" });
      return;
    }
    const usedColors = new Set(state.teams.map((t) => t.colorIndex));
    let colorIndex = 0;
    for (let i = 0; i < TEAM_PALETTE.length; i++) {
      if (!usedColors.has(i)) {
        colorIndex = i;
        break;
      }
    }
    const palette = TEAM_PALETTE[colorIndex];
    state.teams.push({
      id: `team-${state.nextTeamSeq++}`,
      name: state.settings.wordLanguage === "en" ? palette.defaultNameEn : palette.defaultNameRu,
      colorIndex,
      score: 0,
      turnsPlayed: 0,
      totalScored: 0,
      totalSkipped: 0,
      explainerCursor: 0,
    });
    this.saveState(state);
    this.broadcastState(state);
  }

  private handleRemoveTeam(
    ws: WebSocket,
    state: StoredRoomState,
    senderId: string | null,
    teamId: string
  ): void {
    if (!this.requireHost(ws, state, senderId)) return;
    if (state.phase !== "lobby") return;
    if (state.teams.length <= MIN_TEAMS) {
      this.sendTo(ws, { type: "error", code: "MIN_TEAMS", message: "Minimum 2 teams required" });
      return;
    }
    const idx = state.teams.findIndex((t) => t.id === teamId);
    if (idx === -1) return;
    state.teams.splice(idx, 1);
    const fallbackTeam = state.teams[0];
    for (const p of state.players) {
      if (p.teamId === teamId) p.teamId = fallbackTeam.id;
    }
    this.saveState(state);
    this.broadcastState(state);
  }

  private handleRenameTeam(
    ws: WebSocket,
    state: StoredRoomState,
    senderId: string | null,
    teamId: string,
    rawName: string
  ): void {
    if (!this.requireHost(ws, state, senderId)) return;
    const team = state.teams.find((t) => t.id === teamId);
    if (!team) return;
    const name = sanitizeDisplayName(rawName, MAX_TEAM_NAME_LENGTH);
    if (!name) return;
    team.name = name;
    this.saveState(state);
    this.broadcastState(state);
  }

  private handleKickPlayer(
    ws: WebSocket,
    state: StoredRoomState,
    senderId: string | null,
    targetPlayerId: string
  ): void {
    if (!this.requireHost(ws, state, senderId)) return;
    if (targetPlayerId === senderId) return;
    const idx = state.players.findIndex((p) => p.id === targetPlayerId);
    if (idx === -1) return;
    state.players.splice(idx, 1);
    for (const sock of this.ctx.getWebSockets()) {
      const a = sock.deserializeAttachment() as SocketAttachment | null;
      if (a?.playerId === targetPlayerId) {
        this.sendTo(sock, { type: "error", code: "KICKED", message: "Removed by host" });
        try {
          sock.close(4001, "Kicked by host");
        } catch {
          // ignore
        }
      }
    }
    this.ensureHost(state);
    this.saveState(state);
    this.broadcastState(state);
  }

  private handleUpdateSettings(
    ws: WebSocket,
    state: StoredRoomState,
    senderId: string | null,
    patch: Partial<RoomSettings>
  ): void {
    if (!this.requireHost(ws, state, senderId)) return;
    if (state.phase !== "lobby") {
      this.sendTo(ws, { type: "error", code: "INVALID_PHASE", message: "Settings locked during game" });
      return;
    }
    state.settings = clampSettings(state.settings, patch ?? {});
    this.saveState(state);
    this.broadcastState(state);
  }

  private async handleStartGame(
    ws: WebSocket,
    state: StoredRoomState,
    senderId: string | null
  ): Promise<void> {
    if (!this.requireHost(ws, state, senderId)) return;
    if (state.phase !== "lobby") return;

    const validation = validateCanStart(state.teams, state.players);
    if (!validation.ok) {
      this.sendTo(ws, {
        type: "error",
        code: "NOT_ENOUGH_TEAMS",
        message: "At least 2 teams must have players to start",
      });
      return;
    }

    for (const team of state.teams) {
      team.score = 0;
      team.turnsPlayed = 0;
      team.totalScored = 0;
      team.totalSkipped = 0;
      team.explainerCursor = 0;
    }

    state.activeTeamOrder = validation.activeTeamIds;
    state.completedTurnsInRound = 0;
    state.winnerTeamId = null;
    state.deck = [];
    state.usedWordIds = [];
    state.deckLang = state.settings.wordLanguage;
    state.deckDifficulty = state.settings.difficulty;

    await this.ensureDeck(state, 100);

    const firstTeamId = state.activeTeamOrder[0];
    state.turn = this.createTurnState(state, 1, firstTeamId);
    state.phase = "ready";
    this.saveState(state);
    this.broadcastState(state);
  }

  private async handleStartTurn(
    ws: WebSocket,
    state: StoredRoomState,
    senderId: string | null
  ): Promise<void> {
    if (state.phase !== "ready" || !state.turn) return;
    if (state.turn.explainerId !== senderId) {
      this.sendTo(ws, {
        type: "error",
        code: "NOT_EXPLAINER",
        message: "Only the current explainer can start the turn",
      });
      return;
    }

    await this.ensureDeck(state, 40);
    const nextWord = this.popNextWord(state);
    const now = Date.now();
    const turnEndsAt = now + state.settings.turnDurationSec * 1000;

    state.turn.startedAt = now;
    state.turn.turnEndsAt = turnEndsAt;
    state.turn.currentWord = nextWord;
    state.turn.words = [];
    state.turn.scoredCount = 0;
    state.turn.skippedCount = 0;
    state.phase = "playing";

    await this.ctx.storage.setAlarm(turnEndsAt);
    this.saveState(state);
    this.broadcastState(state);
  }

  private async handleWordAction(
    ws: WebSocket,
    state: StoredRoomState,
    senderId: string | null,
    wordId: number,
    status: WordStatus
  ): Promise<void> {
    if (state.phase !== "playing" || !state.turn) return;
    if (state.turn.explainerId !== senderId) {
      this.sendTo(ws, { type: "error", code: "NOT_EXPLAINER", message: "Not your turn" });
      return;
    }
    if (state.turn.turnEndsAt !== null && Date.now() >= state.turn.turnEndsAt) {
      state.phase = "review";
      state.turn.currentWord = null;
      this.saveState(state);
      this.broadcastState(state);
      return;
    }
    if (status !== "scored" && status !== "skipped") return;

    const current = state.turn.currentWord;
    if (!current || current.id !== wordId) {
      // Ignore stale duplicate tap cleanly
      return;
    }

    state.turn.words.push({
      wordId: current.id,
      word: current.word,
      status,
    });
    const counts = calculateTurnCounts(state.turn.words);
    state.turn.scoredCount = counts.scoredCount;
    state.turn.skippedCount = counts.skippedCount;

    await this.ensureDeck(state, 20);
    state.turn.currentWord = this.popNextWord(state);
    this.saveState(state);
    this.broadcastState(state);
  }

  private handleToggleReviewWord(
    ws: WebSocket,
    state: StoredRoomState,
    senderId: string | null,
    index: number
  ): void {
    if (state.phase !== "review" || !state.turn) return;
    const player = state.players.find((p) => p.id === senderId);
    if (!player || (!player.isHost && player.id !== state.turn.explainerId)) {
      this.sendTo(ws, {
        type: "error",
        code: "FORBIDDEN",
        message: "Only the explainer or host can edit words",
      });
      return;
    }
    if (!Number.isInteger(index) || index < 0 || index >= state.turn.words.length) return;

    const entry = state.turn.words[index];
    entry.status = entry.status === "scored" ? "skipped" : "scored";
    const counts = calculateTurnCounts(state.turn.words);
    state.turn.scoredCount = counts.scoredCount;
    state.turn.skippedCount = counts.skippedCount;
    this.saveState(state);
    this.broadcastState(state);
  }

  private handleConfirmTurn(
    ws: WebSocket,
    state: StoredRoomState,
    senderId: string | null
  ): void {
    if (state.phase !== "review" || !state.turn) return;
    const player = state.players.find((p) => p.id === senderId);
    if (!player || (!player.isHost && player.id !== state.turn.explainerId)) {
      this.sendTo(ws, {
        type: "error",
        code: "FORBIDDEN",
        message: "Only the explainer or host can confirm the turn",
      });
      return;
    }

    const activeTeam = state.teams.find((t) => t.id === state.turn?.teamId);
    if (activeTeam) {
      const counts = calculateTurnCounts(state.turn.words);
      const delta = calculateTurnDelta(state.turn.words, state.settings.skipPenalty);
      activeTeam.score += delta;
      activeTeam.turnsPlayed += 1;
      activeTeam.totalScored += counts.scoredCount;
      activeTeam.totalSkipped += counts.skippedCount;
      activeTeam.explainerCursor += 1;
    }

    const currentRound = state.turn.round;
    state.completedTurnsInRound += 1;
    const totalTeams = state.activeTeamOrder.length;
    const completedFullRound = state.completedTurnsInRound >= totalTeams;

    if (completedFullRound) {
      const activeTeams = state.teams.filter((t) => state.activeTeamOrder.includes(t.id));
      const evaluation = evaluateWinner(activeTeams, state.settings.targetScore, true);
      if (evaluation.finished && evaluation.winnerTeamId) {
        state.winnerTeamId = evaluation.winnerTeamId;
        state.phase = "finished";
        this.saveState(state);
        this.broadcastState(state);
        return;
      }
      state.completedTurnsInRound = 0;
    }

    const nextRound = completedFullRound ? currentRound + 1 : currentRound;
    const nextTeamId = state.activeTeamOrder[state.completedTurnsInRound];
    state.turn = this.createTurnState(state, nextRound, nextTeamId);
    state.phase = "ready";
    this.saveState(state);
    this.broadcastState(state);
  }

  private handlePlayAgain(
    ws: WebSocket,
    state: StoredRoomState,
    senderId: string | null
  ): void {
    if (!this.requireHost(ws, state, senderId)) return;
    if (state.phase !== "finished" && state.phase !== "review" && state.phase !== "ready") return;
    for (const team of state.teams) {
      team.score = 0;
      team.turnsPlayed = 0;
      team.totalScored = 0;
      team.totalSkipped = 0;
      team.explainerCursor = 0;
    }
    state.phase = "lobby";
    state.turn = null;
    state.winnerTeamId = null;
    state.completedTurnsInRound = 0;
    state.activeTeamOrder = [];
    this.saveState(state);
    this.broadcastState(state);
  }

  // ---- Helpers ----

  private async ensureDeck(state: StoredRoomState, minSize: number): Promise<void> {
    if (
      state.deckLang !== state.settings.wordLanguage ||
      state.deckDifficulty !== state.settings.difficulty
    ) {
      state.deck = [];
      state.usedWordIds = [];
      state.deckLang = state.settings.wordLanguage;
      state.deckDifficulty = state.settings.difficulty;
    }

    if (state.deck.length >= minSize) return;

    const usedSet = new Set(state.usedWordIds);
    const { words, usedFallback } = await fetchWordBatch(
      this.env.DB,
      state.settings.wordLanguage,
      state.settings.difficulty,
      usedSet,
      150
    );

    state.usingFallbackWords = usedFallback;
    if (state.usedWordIds.length > 5000) {
      state.usedWordIds = state.usedWordIds.slice(-2500);
    }

    const existingDeckIds = new Set(state.deck.map((w) => w.id));
    for (const card of words) {
      if (!existingDeckIds.has(card.id)) {
        state.deck.push(card);
        existingDeckIds.add(card.id);
      }
    }
  }

  private popNextWord(state: StoredRoomState): WordCard | null {
    const card = state.deck.shift() ?? null;
    if (card) {
      state.usedWordIds.push(card.id);
    }
    return card;
  }

  private createTurnState(state: StoredRoomState, round: number, teamId: string): TurnState {
    const team = state.teams.find((t) => t.id === teamId);
    const members = state.players.filter((p) => p.teamId === teamId);
    const connectedMembers = members.filter((p) => p.connected);
    const pool = connectedMembers.length > 0 ? connectedMembers : members;
    const cursor = team ? team.explainerCursor : 0;
    const explainer = pool.length > 0 ? pool[cursor % pool.length] : state.players[0];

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

  private pickSmallestTeam(state: StoredRoomState): Team {
    let best = state.teams[0];
    let bestCount = Infinity;
    for (const team of state.teams) {
      const count = state.players.filter((p) => p.teamId === team.id).length;
      if (count < bestCount) {
        bestCount = count;
        best = team;
      }
    }
    return best;
  }

  private ensureHost(state: StoredRoomState): void {
    const currentHost = state.players.find((p) => p.isHost);
    if (currentHost && currentHost.connected) return;

    const nextHost =
      state.players.find((p) => p.connected) ?? state.players[0] ?? null;
    if (!nextHost) return;

    for (const p of state.players) {
      p.isHost = p.id === nextHost.id;
    }
  }

  private requirePlayer(
    ws: WebSocket,
    state: StoredRoomState,
    senderId: string | null
  ): StoredPlayer | null {
    const player = state.players.find((p) => p.id === senderId);
    if (!player) {
      this.sendTo(ws, { type: "error", code: "NOT_JOINED", message: "Join the room first" });
      return null;
    }
    return player;
  }

  private requireHost(
    ws: WebSocket,
    state: StoredRoomState,
    senderId: string | null
  ): boolean {
    const player = this.requirePlayer(ws, state, senderId);
    if (!player) return false;
    if (!player.isHost) {
      this.sendTo(ws, { type: "error", code: "NOT_HOST", message: "Only the host can do this" });
      return false;
    }
    return true;
  }

  private sendTo(ws: WebSocket, payload: ServerMessage): void {
    try {
      ws.send(JSON.stringify(payload));
    } catch {
      // Ignore closed socket send errors
    }
  }

  private broadcastState(state: StoredRoomState): void {
    const serverNow = Date.now();
    for (const ws of this.ctx.getWebSockets()) {
      const attachment = (ws.deserializeAttachment() as SocketAttachment | null) ?? { playerId: null };
      const publicState = buildPublicState(state, attachment.playerId);
      this.sendTo(ws, {
        type: "room_state",
        state: publicState,
        serverNow,
      });
    }
  }
}
