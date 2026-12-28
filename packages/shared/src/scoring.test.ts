import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  calculateTurnCounts,
  calculateTurnDelta,
  clampSettings,
  evaluateWinner,
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
  sanitizeDisplayName,
  validateCanStart,
  type Player,
  type Team,
  type TurnWordEntry,
} from "./index.js";

function makeTeam(id: string, score: number): Team {
  return {
    id,
    name: id,
    colorIndex: 0,
    score,
    turnsPlayed: 1,
    totalScored: Math.max(0, score),
    totalSkipped: 0,
    explainerCursor: 0,
  };
}

function makePlayer(id: string, teamId: string, isHost = false): Player {
  return {
    id,
    name: id,
    teamId,
    isHost,
    connected: true,
    joinedAt: 0,
  };
}

describe("clampSettings", () => {
  it("defaults skipPenalty to 0", () => {
    expect(DEFAULT_SETTINGS.skipPenalty).toBe(0);
  });

  it("clamps duration and target score within allowed bounds", () => {
    const res = clampSettings(DEFAULT_SETTINGS, {
      turnDurationSec: 999,
      targetScore: 3,
      skipPenalty: 0,
      wordLanguage: "en",
      difficulty: "hard",
    });
    expect(res).toEqual({
      turnDurationSec: 180,
      targetScore: 10,
      skipPenalty: 0,
      wordLanguage: "en",
      difficulty: "hard",
    });
  });

  it("ignores invalid values and preserves current settings", () => {
    const res = clampSettings(DEFAULT_SETTINGS, {
      turnDurationSec: Number.NaN,
      skipPenalty: -2 as -1,
      wordLanguage: "de" as "ru",
      difficulty: "extreme" as "all",
    });
    expect(res).toEqual(DEFAULT_SETTINGS);
  });
});

describe("turn scoring", () => {
  const sample: TurnWordEntry[] = [
    { wordId: 1, word: "кот", status: "scored" },
    { wordId: 2, word: "дом", status: "scored" },
    { wordId: 3, word: "лампа", status: "skipped" },
    { wordId: 4, word: "море", status: "scored" },
    { wordId: 5, word: "комета", status: "skipped" },
  ];

  it("counts scored and skipped words", () => {
    expect(calculateTurnCounts(sample)).toEqual({
      scoredCount: 3,
      skippedCount: 2,
    });
  });

  it("applies -1 skip penalty", () => {
    expect(calculateTurnDelta(sample, -1)).toBe(1);
  });

  it("applies 0 skip penalty", () => {
    expect(calculateTurnDelta(sample, 0)).toBe(3);
  });

  it("handles negative total delta with -1 penalty", () => {
    const onlySkips: TurnWordEntry[] = [
      { wordId: 1, word: "a", status: "skipped" },
      { wordId: 2, word: "b", status: "skipped" },
    ];
    expect(calculateTurnDelta(onlySkips, -1)).toBe(-2);
  });
});

describe("evaluateWinner", () => {
  it("does not finish mid-round even when a team exceeds targetScore", () => {
    const teams = [makeTeam("t1", 55), makeTeam("t2", 20)];
    expect(evaluateWinner(teams, 50, false)).toEqual({
      finished: false,
      winnerTeamId: null,
      tiebreakerRound: false,
    });
  });

  it("finishes when round completes and one team leads >= targetScore", () => {
    const teams = [makeTeam("t1", 55), makeTeam("t2", 52)];
    expect(evaluateWinner(teams, 50, true)).toEqual({
      finished: true,
      winnerTeamId: "t1",
      tiebreakerRound: false,
    });
  });

  it("triggers tiebreaker round when leaders tie >= targetScore", () => {
    const teams = [makeTeam("t1", 52), makeTeam("t2", 52), makeTeam("t3", 30)];
    expect(evaluateWinner(teams, 50, true)).toEqual({
      finished: false,
      winnerTeamId: null,
      tiebreakerRound: true,
    });
  });

  it("does not finish when highest score is below targetScore", () => {
    const teams = [makeTeam("t1", 49), makeTeam("t2", 40)];
    expect(evaluateWinner(teams, 50, true)).toEqual({
      finished: false,
      winnerTeamId: null,
      tiebreakerRound: false,
    });
  });
});

describe("room codes and validation", () => {
  it("generates valid room codes from unambiguous alphabet", () => {
    for (let i = 0; i < 30; i++) {
      const code = generateRoomCode();
      expect(code).toHaveLength(ROOM_CODE_LENGTH);
      expect(isValidRoomCode(code)).toBe(true);
      for (const ch of code) {
        expect(ROOM_CODE_ALPHABET).toContain(ch);
      }
    }
    expect(isValidRoomCode("O0I1")).toBe(false);
    expect(normalizeRoomCode(" ab-cd ")).toBe("ABCD");
  });

  it("validates teams before starting", () => {
    const teams = [makeTeam("t1", 0), makeTeam("t2", 0)];
    const onlyOneTeam = [makePlayer("p1", "t1", true), makePlayer("p2", "t1")];
    expect(validateCanStart(teams, onlyOneTeam).ok).toBe(false);

    const twoSingles = [makePlayer("p1", "t1", true), makePlayer("p2", "t2")];
    const singleRes = validateCanStart(teams, twoSingles);
    expect(singleRes.ok).toBe(true);
    expect(singleRes.hasSinglePlayerTeamWarning).toBe(true);

    const fullTeams = [
      makePlayer("p1", "t1", true),
      makePlayer("p2", "t1"),
      makePlayer("p3", "t2"),
      makePlayer("p4", "t2"),
    ];
    const fullRes = validateCanStart(teams, fullTeams);
    expect(fullRes.ok).toBe(true);
    expect(fullRes.hasSinglePlayerTeamWarning).toBe(false);
  });

  it("sanitizes display names", () => {
    expect(sanitizeDisplayName("  Алиса   Смирнова  ", 10)).toBe("Алиса Смир");
  });
});
