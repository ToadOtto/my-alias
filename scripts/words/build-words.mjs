#!/usr/bin/env node
/**
 * Word database builder for My Alias (RU + EN).
 *
 * Downloads open-source Russian & English word/noun/frequency lists,
 * cleans and deduplicates them, assigns difficulty tiers (1=easy, 2=medium, 3=hard)
 * based on frequency rank, writes:
 *   - data/words/ru.txt          (word\tdifficulty per line, UTF-8)
 *   - data/words/en.txt          (word\tdifficulty per line, UTF-8)
 *   - apps/worker/seed/batches/  (chunked SQL files ready for Cloudflare D1)
 *
 * Flags:
 *   --from-local         Skip downloading; regenerate SQL batches from data/words/*.txt
 *   --custom-ru <file>   Append/merge custom Russian words (one word per line or word\tdiff)
 *   --custom-en <file>   Append/merge custom English words (one word per line or word\tdiff)
 *   --replace-ru         Replace downloaded RU list with --custom-ru
 *   --replace-en         Replace downloaded EN list with --custom-en
 *   --max-ru <num>       Max Russian words (default: 50000)
 *   --max-en <num>       Max English words (default: 50000)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "../..");
const DATA_DIR = path.join(ROOT_DIR, "data", "words");
const BATCH_DIR = path.join(ROOT_DIR, "apps", "worker", "seed", "batches");

const SOURCES = {
  ruNouns: [
    "https://raw.githubusercontent.com/Harrix/Russian-Nouns/main/dist/russian_nouns.txt",
    "https://raw.githubusercontent.com/Harrix/Russian-Nouns/main/russian_nouns.txt",
  ],
  ruFreq: [
    "https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/ru/ru_50k.txt",
    "https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2016/ru/ru_50k.txt",
  ],
  en30k: [
    "https://raw.githubusercontent.com/arstgit/high-frequency-vocabulary/master/30k.txt",
  ],
  enLemmas: [
    "https://raw.githubusercontent.com/skywind3000/lemma.en/master/lemma.en.txt",
  ],
  enFreq: [
    "https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/en/en_50k.txt",
    "https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2016/en/en_50k.txt",
  ],
};

const RU_STOPWORDS = new Set([
  "это", "как", "так", "или", "для", "что", "кто", "где", "когда", "куда",
  "откуда", "зачем", "почему", "если", "хотя", "чтобы", "потом", "тогда",
  "здесь", "там", "тут", "сюда", "туда", "очень", "даже", "только", "почти",
  "все", "всё", "вся", "весь", "его", "она", "они", "оно", "нас", "вас",
  "вам", "нам", "них", "ним", "ней", "ему", "её", "мой", "моя", "моё",
  "мои", "твой", "твоя", "твоё", "твои", "наш", "наша", "наше", "наши",
  "ваш", "ваша", "ваше", "ваши", "свой", "своя", "своё", "свои", "себя",
  "себе", "собой", "сам", "сама", "само", "сами", "этой", "этого", "этому",
  "этим", "этом", "этот", "эта", "эти", "этих", "этим", "этими", "тот",
  "та", "то", "те", "того", "той", "тому", "тем", "том", "тех", "теми",
  "при", "про", "без", "под", "над", "между", "через", "после", "перед",
  "возле", "около", "вместо", "кроме", "среди", "вокруг", "внутри", "снаружи",
  "быть", "был", "была", "было", "были", "будет", "будут", "будем", "будешь",
  "есть", "нет", "не", "ни", "да", "ли", "же", "бы", "уже", "еще", "ещё",
  "может", "можно", "нужно", "надо", "нельзя", "один", "одна", "одно", "одни",
  "два", "две", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять",
  "десять", "много", "мало", "больше", "меньше", "снова", "опять", "всегда",
  "никогда", "иногда", "часто", "редко", "теперь", "сейчас", "сегодня",
  "вчера", "завтра", "пока", "ведь", "раз", "вот", "вон", "чем", "кем",
]);

const EN_STOPWORDS = new Set([
  "the", "and", "for", "that", "this", "with", "you", "your", "yours", "are",
  "was", "were", "have", "has", "had", "not", "but", "what", "all", "can",
  "when", "who", "will", "more", "from", "there", "their", "they", "them",
  "these", "those", "been", "would", "could", "should", "shall", "might",
  "may", "must", "does", "did", "done", "doing", "its", "his", "her", "hers",
  "him", "she", "our", "ours", "out", "into", "onto", "upon", "about", "above",
  "below", "over", "under", "again", "further", "then", "once", "here", "where",
  "why", "how", "any", "both", "each", "few", "most", "other", "some", "such",
  "only", "own", "same", "than", "too", "very", "just", "because", "while",
  "after", "before", "between", "through", "during", "without", "within",
  "also", "now", "well", "way", "even", "back", "still", "get", "got", "make",
  "made", "like", "know", "take", "took", "come", "came", "say", "said", "see",
  "saw", "look", "want", "give", "gave", "use", "used", "find", "found", "tell",
  "told", "ask", "seem", "feel", "felt", "try", "tried", "leave", "left",
  "put", "let", "yet", "ever", "never", "always", "often", "already", "though",
  "although", "until", "unless", "since", "whether", "neither", "either",
  "every", "nothing", "something", "anything", "everything", "someone", "anyone",
  "everyone", "nobody", "myself", "yourself", "himself", "herself", "itself",
  "ourselves", "themselves", "whom", "whose", "which", "much", "many", "really",
  "maybe", "perhaps", "gonna", "wanna", "gotta", "dont", "cant", "wont", "didnt",
  "isnt", "arent", "wasnt", "werent", "havent", "hasnt", "hadnt", "wouldnt",
  "couldnt", "shouldnt", "yeah", "yep", "nope", "okay", "hey", "hmm", "uhh",
  "lol", "btw", "omg", "wtf", "xxx", "www", "http", "https", "com", "org",
]);

const RU_WORD_RE = /^[а-яё]{3,22}(?:-[а-яё]{2,15})?$/;
const EN_WORD_RE = /^[a-z]{3,22}$/;

const ROWS_PER_INSERT = 100;
const ROWS_PER_FILE = 2500;

function parseArgs(argv) {
  const args = {
    fromLocal: false,
    customRu: null,
    customEn: null,
    replaceRu: false,
    replaceEn: false,
    maxRu: 50000,
    maxEn: 50000,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--from-local") args.fromLocal = true;
    else if (a === "--custom-ru") args.customRu = argv[++i];
    else if (a === "--custom-en") args.customEn = argv[++i];
    else if (a === "--replace-ru") args.replaceRu = true;
    else if (a === "--replace-en") args.replaceEn = true;
    else if (a === "--max-ru") args.maxRu = Number(argv[++i]) || 50000;
    else if (a === "--max-en") args.maxEn = Number(argv[++i]) || 50000;
  }
  return args;
}

async function fetchTextWithFallback(urls, label) {
  let lastErr;
  for (const url of urls) {
    try {
      console.log(`Downloading ${label}: ${url}`);
      const res = await fetch(url, {
        headers: { "User-Agent": "my-alias-word-builder/1.0" },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      const text = await res.text();
      console.log(`  OK (${(text.length / 1024).toFixed(0)} KB)`);
      return text;
    } catch (err) {
      lastErr = err;
      console.warn(`  Failed ${url}: ${err.message}`);
    }
  }
  throw new Error(`All sources failed for ${label}: ${lastErr?.message}`);
}

function parseFreqList(text, regex, stopwords) {
  const rankMap = new Map();
  const lines = text.split(/\r?\n/);
  let rank = 1;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split(/\s+/);
    const word = parts[0].toLowerCase().replace(/ё/g, "е");
    const rawWord = parts[0].toLowerCase();
    if (!regex.test(rawWord) || stopwords.has(rawWord) || stopwords.has(word)) continue;
    if (!rankMap.has(rawWord)) {
      rankMap.set(rawWord, rank++);
    }
    if (!rankMap.has(word)) {
      rankMap.set(word, rankMap.get(rawWord));
    }
  }
  return rankMap;
}

function readWordFile(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  const items = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const [rawWord, rawDiff] = line.split(/[\t,;]+/);
    const word = (rawWord ?? "").trim().toLowerCase();
    const diff = Number(rawDiff);
    const difficulty = diff === 1 || diff === 2 || diff === 3 ? diff : 2;
    if (word) items.push({ word, difficulty });
  }
  return items;
}

function assignDifficulty(entries) {
  return entries.map((item, idx) => {
    if (item.explicitDiff) return { word: item.word, difficulty: item.explicitDiff };
    const difficulty = idx < 5000 ? 1 : idx < 20000 ? 2 : 3;
    return { word: item.word, difficulty };
  });
}

function dedupeAndSort(candidates, freqMap, maxCount) {
  const seen = new Set();
  const list = [];
  for (const item of candidates) {
    const w = item.word;
    if (seen.has(w)) continue;
    seen.add(w);
    const freqRank =
      freqMap.get(w) ??
      freqMap.get(w.replace(/ё/g, "е")) ??
      1_000_000 + list.length;
    list.push({
      word: w,
      rank: freqRank,
      explicitDiff: item.explicitDiff ?? null,
    });
  }
  list.sort((a, b) => a.rank - b.rank || a.word.localeCompare(b.word));
  return assignDifficulty(list.slice(0, maxCount));
}

async function buildRussian(args) {
  if (args.replaceRu && args.customRu) {
    const custom = readWordFile(args.customRu)
      .filter((x) => RU_WORD_RE.test(x.word))
      .map((x) => ({ word: x.word, explicitDiff: x.difficulty }));
    return dedupeAndSort(custom, new Map(), args.maxRu);
  }

  const [nounsText, freqText] = await Promise.all([
    fetchTextWithFallback(SOURCES.ruNouns, "RU nouns"),
    fetchTextWithFallback(SOURCES.ruFreq, "RU frequency"),
  ]);

  const freqMap = parseFreqList(freqText, RU_WORD_RE, RU_STOPWORDS);
  const candidates = [];

  for (const raw of nounsText.split(/\r?\n/)) {
    const word = raw.trim().toLowerCase();
    if (!RU_WORD_RE.test(word) || RU_STOPWORDS.has(word)) continue;
    // Skip very obscure hyphenated entries beyond 2 parts or leading/trailing hyphens
    if (word.startsWith("-") || word.endsWith("-")) continue;
    candidates.push({ word });
  }

  if (args.customRu) {
    for (const item of readWordFile(args.customRu)) {
      if (RU_WORD_RE.test(item.word)) {
        candidates.push({ word: item.word, explicitDiff: item.difficulty });
      }
    }
  }

  return dedupeAndSort(candidates, freqMap, args.maxRu);
}

async function buildEnglish(args) {
  if (args.replaceEn && args.customEn) {
    const custom = readWordFile(args.customEn)
      .filter((x) => EN_WORD_RE.test(x.word))
      .map((x) => ({ word: x.word, explicitDiff: x.difficulty }));
    return dedupeAndSort(custom, new Map(), args.maxEn);
  }

  const [list30kText, lemmaText, freqText] = await Promise.all([
    fetchTextWithFallback(SOURCES.en30k, "EN 30k"),
    fetchTextWithFallback(SOURCES.enLemmas, "EN lemmas").catch((err) => {
      console.warn(`Optional EN lemmas skipped: ${err.message}`);
      return "";
    }),
    fetchTextWithFallback(SOURCES.enFreq, "EN frequency"),
  ]);

  const freqMap = parseFreqList(freqText, EN_WORD_RE, EN_STOPWORDS);
  const candidates = [];

  const pushIfValid = (raw) => {
    const w = raw.trim().toLowerCase();
    if (!EN_WORD_RE.test(w) || EN_STOPWORDS.has(w)) return;
    candidates.push({ word: w });
  };

  // Parse skywind3000/lemma.en: lines like "abandon/1234 -> abandoned,abandoning"
  if (lemmaText) {
    for (const raw of lemmaText.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith(";")) continue;
      const head = line.split("->")[0].split("/")[0].trim();
      pushIfValid(head);
    }
  }

  // Parse arstgit/high-frequency-vocabulary 30k.txt
  for (const raw of list30kText.split(/\r?\n/)) {
    const word = raw.trim().split(/\s+/)[0];
    if (word) pushIfValid(word);
  }

  // Supplement from en_50k frequency list if needed to reach target size
  for (const raw of freqText.split(/\r?\n/)) {
    const word = raw.trim().split(/\s+/)[0];
    if (word) pushIfValid(word);
  }

  if (args.customEn) {
    for (const item of readWordFile(args.customEn)) {
      if (EN_WORD_RE.test(item.word)) {
        candidates.push({ word: item.word, explicitDiff: item.difficulty });
      }
    }
  }

  return dedupeAndSort(candidates, freqMap, args.maxEn);
}

function writeWordTxt(lang, entries) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const filePath = path.join(DATA_DIR, `${lang}.txt`);
  const content = entries.map((e) => `${e.word}\t${e.difficulty}`).join("\n") + "\n";
  fs.writeFileSync(filePath, content, "utf8");
  console.log(`Wrote ${entries.length} words to ${path.relative(ROOT_DIR, filePath)}`);
}

function sqlEscape(str) {
  return str.replace(/'/g, "''");
}

function writeSqlBatches(ruEntries, enEntries) {
  fs.rmSync(BATCH_DIR, { recursive: true, force: true });
  fs.mkdirSync(BATCH_DIR, { recursive: true });

  fs.writeFileSync(
    path.join(BATCH_DIR, "000_clear.sql"),
    "DELETE FROM words;\nDELETE FROM word_meta;\n",
    "utf8"
  );

  let fileCount = 1;
  const emitLang = (lang, entries) => {
    let batchIdx = 1;
    for (let i = 0; i < entries.length; i += ROWS_PER_FILE) {
      const slice = entries.slice(i, i + ROWS_PER_FILE);
      const stmts = [];
      for (let j = 0; j < slice.length; j += ROWS_PER_INSERT) {
        const chunk = slice.slice(j, j + ROWS_PER_INSERT);
        const values = chunk
          .map((item, offset) => {
            const seqId = i + j + offset + 1;
            return `('${lang}', ${seqId}, '${sqlEscape(item.word)}', ${item.difficulty})`;
          })
          .join(",\n");
        stmts.push(
          `INSERT OR IGNORE INTO words (lang, seq_id, word, difficulty) VALUES\n${values};`
        );
      }
      const fname = `${String(batchIdx).padStart(3, "0")}_${lang}.sql`;
      const outName = lang === "ru" ? `1_${fname}` : `2_${fname}`;
      fs.writeFileSync(path.join(BATCH_DIR, outName), stmts.join("\n\n") + "\n", "utf8");
      batchIdx++;
      fileCount++;
    }
  };

  emitLang("ru", ruEntries);
  emitLang("en", enEntries);

  const now = new Date().toISOString();
  const metaSql = [
    `INSERT OR REPLACE INTO word_meta (lang, total_count, updated_at) VALUES ('ru', ${ruEntries.length}, '${now}');`,
    `INSERT OR REPLACE INTO word_meta (lang, total_count, updated_at) VALUES ('en', ${enEntries.length}, '${now}');`,
  ].join("\n") + "\n";
  fs.writeFileSync(path.join(BATCH_DIR, "999_meta.sql"), metaSql, "utf8");
  fileCount++;

  console.log(
    `Generated ${fileCount} SQL batch files in ${path.relative(ROOT_DIR, BATCH_DIR)}`
  );
}

function summarize(lang, entries) {
  const counts = { 1: 0, 2: 0, 3: 0 };
  for (const e of entries) counts[e.difficulty] = (counts[e.difficulty] ?? 0) + 1;
  console.log(
    `  [${lang.toUpperCase()}] total=${entries.length} (easy=${counts[1]}, medium=${counts[2]}, hard=${counts[3]})`
  );
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  let ruEntries;
  let enEntries;

  if (args.fromLocal) {
    console.log("Loading local word lists from data/words/...");
    ruEntries = readWordFile(path.join(DATA_DIR, "ru.txt"));
    enEntries = readWordFile(path.join(DATA_DIR, "en.txt"));
  } else {
    ruEntries = await buildRussian(args);
    enEntries = await buildEnglish(args);
    writeWordTxt("ru", ruEntries);
    writeWordTxt("en", enEntries);
  }

  summarize("ru", ruEntries);
  summarize("en", enEntries);

  if (ruEntries.length < 1000 || enEntries.length < 1000) {
    console.warn("Warning: One of the word lists has fewer than 1,000 entries.");
  }

  writeSqlBatches(ruEntries, enEntries);
  console.log("Done! Next step: npm run words:seed:local (or words:seed:remote)");
}

main().catch((err) => {
  console.error("Failed to build word database:", err);
  process.exit(1);
});
