import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@alias/shared";
import { buildPublicState, type StoredRoomState } from "./state.js";
import { sampleUniqueIds } from "./words.js";

function makeRoomState(phase: StoredRoomState["phase"]): StoredRoomState {
  return {
    initialized: true,
    code: "ABCD",
    phase,
    settings: { ...DEFAULT_SETTINGS },
    players: [
      { id: "p1", name: "Alice", teamId: "t1", isHost: true, connected: true, joinedAt: 1, sessionToken: "secret-1" },
      { id: "p2", name: "Bob", teamId: "t1", isHost: false, connected: true, joinedAt: 2, sessionToken: "secret-2" },
      { id: "p3", name: "Carol", teamId: "t2", isHost: false, connected: true, joinedAt: 3, sessionToken: "secret-3" },
    ],
    teams: [
      { id: "t1", name: "Alpha", colorIndex: 0, score: 0, turnsPlayed: 0, totalScored: 0, totalSkipped: 0, explainerCursor: 0 },
      { id: "t2", name: "Beta", colorIndex: 1, score: 0, turnsPlayed: 0, totalScored: 0, totalSkipped: 0, explainerCursor: 0 },
    ],
    turn: {
      round: 1,
      teamId: "t1",
      explainerId: "p1",
      startedAt: 1000,
      turnEndsAt: 61000,
      currentWord: { id: 42, word: "телескоп", difficulty: 1 },
      words: [],
      scoredCount: 0,
      skippedCount: 0,
    },
    winnerTeamId: null,
    completedTurnsInRound: 0,
    activeTeamOrder: ["t1", "t2"],
    deck: [],
    usedWordIds: [],
    deckLang: "ru",
    deckDifficulty: "all",
    usingFallbackWords: false,
    wordCounts: { ru: 50000, en: 50000 },
    nextTeamSeq: 3,
  };
}

describe("buildPublicState word privacy", () => {
  it("reveals currentWord only to the active explainer during playing phase", () => {
    const state = makeRoomState("playing");
    const explainerView = buildPublicState(state, "p1");
    const teammateView = buildPublicState(state, "p2");
    const opponentView = buildPublicState(state, "p3");

    expect(explainerView.turn?.currentWord?.word).toBe("телескоп");
    expect(teammateView.turn?.currentWord).toBeNull();
    expect(opponentView.turn?.currentWord).toBeNull();
  });

  it("hides sessionToken from public player objects", () => {
    const state = makeRoomState("lobby");
    const pub = buildPublicState(state, "p1");
    for (const p of pub.players) {
      expect("sessionToken" in p).toBe(false);
    }
  });

  it("hides currentWord outside playing phase", () => {
    const state = makeRoomState("review");
    const explainerView = buildPublicState(state, "p1");
    expect(explainerView.turn?.currentWord).toBeNull();
  });
});

describe("sampleUniqueIds", () => {
  it("returns unique ids excluding already used ids", () => {
    const exclude = new Set([1, 2, 3, 4, 5]);
    const ids = sampleUniqueIds(1, 20, 10, exclude);
    expect(ids).toHaveLength(10);
    expect(new Set(ids).size).toBe(10);
    for (const id of ids) {
      expect(id).toBeGreaterThanOrEqual(1);
      expect(id).toBeLessThanOrEqual(20);
      expect(exclude.has(id)).toBe(false);
    }
  });
});
