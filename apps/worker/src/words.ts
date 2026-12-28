import type { WordCard, WordCounts, WordDifficulty, WordLanguage } from "@alias/shared";

const FALLBACK_RU: readonly string[] = [
  "космос", "пират", "водопад", "гитара", "снеговик", "вулкан", "телескоп", "компас",
  "якорь", "лабиринт", "дракон", "маяк", "попугай", "парашют", "пицца", "динозавр",
  "калейдоскоп", "балет", "термос", "эхо", "кактус", "светофор", "детектив", "карусель",
  "фонарь", "глобус", "мост", "рыцарь", "шторм", "панда", "радуга", "бинокль",
  "скрипка", "медаль", "зонтик", "остров", "часы", "бумеранг", "самолёт", "шахматы",
];

const FALLBACK_EN: readonly string[] = [
  "astronaut", "pirate", "waterfall", "guitar", "snowman", "volcano", "telescope", "compass",
  "anchor", "labyrinth", "dragon", "lighthouse", "parrot", "parachute", "pizza", "dinosaur",
  "kaleidoscope", "ballet", "thermos", "echo", "cactus", "detective", "carousel", "lantern",
  "globe", "bridge", "knight", "storm", "panda", "rainbow", "binoculars", "violin",
  "medal", "umbrella", "island", "clock", "boomerang", "airplane", "chess", "penguin",
];

const IN_CHUNK_SIZE = 50;

export function difficultyToNumber(diff: WordDifficulty): 1 | 2 | 3 | null {
  if (diff === "easy") return 1;
  if (diff === "medium") return 2;
  if (diff === "hard") return 3;
  return null;
}

export function sampleUniqueIds(
  minId: number,
  maxId: number,
  count: number,
  exclude: ReadonlySet<number>,
  rng: () => number = Math.random
): number[] {
  const rangeSize = maxId - minId + 1;
  if (rangeSize <= 0 || count <= 0) return [];

  const result: number[] = [];
  const picked = new Set<number>();
  const target = Math.min(count, rangeSize);

  // Fast random probing when the excluded set leaves plenty of room
  const maxAttempts = target * 6;
  let attempts = 0;
  while (result.length < target && attempts < maxAttempts) {
    attempts++;
    const candidate = minId + Math.floor(rng() * rangeSize);
    if (!exclude.has(candidate) && !picked.has(candidate)) {
      picked.add(candidate);
      result.push(candidate);
    }
  }

  // Fallback linear scan if we are close to exhausting the range
  if (result.length < target && rangeSize <= 100_000) {
    const startOffset = Math.floor(rng() * rangeSize);
    for (let i = 0; i < rangeSize && result.length < target; i++) {
      const candidate = minId + ((startOffset + i) % rangeSize);
      if (!exclude.has(candidate) && !picked.has(candidate)) {
        picked.add(candidate);
        result.push(candidate);
      }
    }
  }

  return result;
}

function shuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getFallbackDeck(lang: WordLanguage, usedIds: Set<number>): WordCard[] {
  const source = lang === "ru" ? FALLBACK_RU : FALLBACK_EN;
  const allCards: WordCard[] = source.map((word, idx) => ({
    id: 900_000 + idx + 1,
    word,
    difficulty: 1,
  }));
  const unused = allCards.filter((c) => !usedIds.has(c.id));
  const pool = unused.length >= 10 ? unused : allCards;
  return shuffle(pool.slice());
}

export async function getWordCounts(db: D1Database): Promise<WordCounts> {
  const counts: WordCounts = { ru: 0, en: 0 };
  try {
    const meta = await db
      .prepare("SELECT lang, total_count FROM word_meta")
      .all<{ lang: string; total_count: number }>();

    if (meta.results && meta.results.length > 0) {
      for (const row of meta.results) {
        if (row.lang === "ru") counts.ru = Number(row.total_count) || 0;
        if (row.lang === "en") counts.en = Number(row.total_count) || 0;
      }
      if (counts.ru > 0 || counts.en > 0) return counts;
    }

    const grouped = await db
      .prepare("SELECT lang, COUNT(*) AS cnt FROM words GROUP BY lang")
      .all<{ lang: string; cnt: number }>();
    for (const row of grouped.results ?? []) {
      if (row.lang === "ru") counts.ru = Number(row.cnt) || 0;
      if (row.lang === "en") counts.en = Number(row.cnt) || 0;
    }
  } catch {
    // Migrations may not be applied yet; return zeros gracefully.
  }
  return counts;
}

export async function fetchWordBatch(
  db: D1Database,
  lang: WordLanguage,
  difficulty: WordDifficulty,
  usedIds: Set<number>,
  batchSize = 150
): Promise<{ words: WordCard[]; usedFallback: boolean }> {
  try {
    const diffNum = difficultyToNumber(difficulty);

    const bounds =
      diffNum === null
        ? await db
            .prepare("SELECT MIN(seq_id) AS min_id, MAX(seq_id) AS max_id FROM words WHERE lang = ?")
            .bind(lang)
            .first<{ min_id: number | null; max_id: number | null }>()
        : await db
            .prepare(
              "SELECT MIN(seq_id) AS min_id, MAX(seq_id) AS max_id FROM words WHERE lang = ? AND difficulty = ?"
            )
            .bind(lang, diffNum)
            .first<{ min_id: number | null; max_id: number | null }>();

    if (!bounds || bounds.min_id === null || bounds.max_id === null) {
      return { words: getFallbackDeck(lang, usedIds), usedFallback: true };
    }

    // Request slightly more IDs than needed to absorb any gaps from custom imports
    const sampledIds = sampleUniqueIds(
      Number(bounds.min_id),
      Number(bounds.max_id),
      Math.ceil(batchSize * 1.15),
      usedIds
    );

    if (sampledIds.length === 0) {
      // Deck exhausted for this room — recycle by clearing caller's used set externally or retrying
      const recycled = sampleUniqueIds(
        Number(bounds.min_id),
        Number(bounds.max_id),
        batchSize,
        new Set()
      );
      if (recycled.length === 0) {
        return { words: getFallbackDeck(lang, usedIds), usedFallback: true };
      }
      sampledIds.push(...recycled);
    }

    const cards: WordCard[] = [];
    for (let i = 0; i < sampledIds.length; i += IN_CHUNK_SIZE) {
      const chunk = sampledIds.slice(i, i + IN_CHUNK_SIZE);
      const placeholders = chunk.map(() => "?").join(",");
      const sql =
        diffNum === null
          ? `SELECT seq_id, word, difficulty FROM words WHERE lang = ? AND seq_id IN (${placeholders})`
          : `SELECT seq_id, word, difficulty FROM words WHERE lang = ? AND difficulty = ? AND seq_id IN (${placeholders})`;

      const stmt =
        diffNum === null
          ? db.prepare(sql).bind(lang, ...chunk)
          : db.prepare(sql).bind(lang, diffNum, ...chunk);

      const res = await stmt.all<{ seq_id: number; word: string; difficulty: number }>();
      for (const row of res.results ?? []) {
        cards.push({
          id: Number(row.seq_id),
          word: row.word,
          difficulty: (row.difficulty === 1 || row.difficulty === 2 || row.difficulty === 3
            ? row.difficulty
            : 2) as 1 | 2 | 3,
        });
      }
    }

    if (cards.length === 0) {
      return { words: getFallbackDeck(lang, usedIds), usedFallback: true };
    }

    return { words: shuffle(cards).slice(0, batchSize), usedFallback: false };
  } catch (err) {
    console.error(JSON.stringify({ event: "d1_fetch_error", lang, difficulty, error: String(err) }));
    return { words: getFallbackDeck(lang, usedIds), usedFallback: true };
  }
}
