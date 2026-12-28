import type {
  RoomInfo,
  WordCard,
  WordCounts,
  WordDifficulty,
  WordLanguage,
} from "@alias/shared";

const DEFAULT_WORKER_URL = "http://127.0.0.1:8787";

const CLIENT_FALLBACK_RU: readonly string[] = [
  "космос", "пират", "водопад", "гитара", "снеговик", "вулкан", "телескоп", "компас",
  "якорь", "лабиринт", "дракон", "маяк", "попугай", "парашют", "пицца", "динозавр",
  "калейдоскоп", "балет", "термос", "эхо", "кактус", "светофор", "детектив", "карусель",
  "фонарь", "глобус", "мост", "рыцарь", "шторм", "панда", "радуга", "бинокль",
  "скрипка", "медаль", "зонтик", "остров", "часы", "бумеранг", "самолёт", "шахматы",
];

const CLIENT_FALLBACK_EN: readonly string[] = [
  "astronaut", "pirate", "waterfall", "guitar", "snowman", "volcano", "telescope", "compass",
  "anchor", "labyrinth", "dragon", "lighthouse", "parrot", "parachute", "pizza", "dinosaur",
  "kaleidoscope", "ballet", "thermos", "echo", "cactus", "detective", "carousel", "lantern",
  "globe", "bridge", "knight", "storm", "panda", "rainbow", "binoculars", "violin",
  "medal", "umbrella", "island", "clock", "boomerang", "airplane", "chess", "penguin",
];

export function getWorkerHttpUrl(): string {
  const raw = process.env.NEXT_PUBLIC_WORKER_URL || DEFAULT_WORKER_URL;
  return raw.replace(/\/+$/, "");
}

export function getRoomWsUrl(code: string): string {
  const httpUrl = getWorkerHttpUrl();
  const wsBase = httpUrl.replace(/^http/i, "ws");
  return `${wsBase}/api/rooms/${encodeURIComponent(code)}/ws`;
}

export async function fetchHealth(): Promise<{ ok: boolean; words: WordCounts } | null> {
  try {
    const res = await fetch(`${getWorkerHttpUrl()}/api/health`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as { ok: boolean; words: WordCounts };
  } catch {
    return null;
  }
}

export async function createRoom(): Promise<string> {
  const res = await fetch(`${getWorkerHttpUrl()}/api/rooms`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = (await res.json()) as { code: string };
  return data.code;
}

export async function fetchRoomInfo(code: string): Promise<RoomInfo | null> {
  try {
    const res = await fetch(
      `${getWorkerHttpUrl()}/api/rooms/${encodeURIComponent(code)}/info`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    return (await res.json()) as RoomInfo;
  } catch {
    return null;
  }
}

function getClientFallbackDeck(
  lang: WordLanguage,
  excludeIds: ReadonlySet<number>
): WordCard[] {
  const source = lang === "ru" ? CLIENT_FALLBACK_RU : CLIENT_FALLBACK_EN;
  const allCards: WordCard[] = source.map((word, idx) => ({
    id: 950_000 + idx + 1,
    word,
    difficulty: 1,
  }));
  const unused = allCards.filter((c) => !excludeIds.has(c.id));
  const pool = (unused.length >= 10 ? unused : allCards).slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

export async function fetchWordsBatch(params: {
  lang: WordLanguage;
  difficulty: WordDifficulty;
  count?: number;
  excludeIds?: number[];
}): Promise<{ words: WordCard[]; usedFallback: boolean }> {
  const excludeSet = new Set(params.excludeIds ?? []);
  try {
    const res = await fetch(`${getWorkerHttpUrl()}/api/words`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lang: params.lang,
        difficulty: params.difficulty,
        count: params.count ?? 150,
        excludeIds: params.excludeIds?.slice(-2000) ?? [],
      }),
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as { words?: WordCard[]; usedFallback?: boolean };
    if (!Array.isArray(data.words) || data.words.length === 0) {
      return { words: getClientFallbackDeck(params.lang, excludeSet), usedFallback: true };
    }
    return { words: data.words, usedFallback: Boolean(data.usedFallback) };
  } catch {
    return { words: getClientFallbackDeck(params.lang, excludeSet), usedFallback: true };
  }
}
