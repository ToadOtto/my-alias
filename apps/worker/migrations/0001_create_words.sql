CREATE TABLE IF NOT EXISTS words (
  lang TEXT NOT NULL CHECK (lang IN ('ru', 'en')),
  seq_id INTEGER NOT NULL,
  word TEXT NOT NULL,
  difficulty INTEGER NOT NULL DEFAULT 2 CHECK (difficulty IN (1, 2, 3)),
  PRIMARY KEY (lang, seq_id),
  UNIQUE (lang, word)
);

CREATE TABLE IF NOT EXISTS word_meta (
  lang TEXT PRIMARY KEY,
  total_count INTEGER NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_words_lang_diff_seq
  ON words (lang, difficulty, seq_id);
