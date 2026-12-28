# Гайд по базе данных слов (RU + EN)

В репозитории уже подготовлены **100 000 очищенных слов**:
- **`data/words/ru.txt`** — **50 000 русских существительных** (`easy=5 000`, `medium=15 000`, `hard=30 000`)
- **`data/words/en.txt`** — **50 000 английских слов** (`easy=5 000`, `medium=15 000`, `hard=30 000`)

Формат файлов: UTF-8, по одной записи на строку `слово<TAB>сложность`, где сложность:
- `1` — лёгкие (самые частые слова)
- `2` — средние
- `3` — сложные (более редкие)

---

## 1. Откуда берутся слова и их лицензии

Скрипт `scripts/words/build-words.mjs` автоматически скачивает и объединяет открытые словари:

| Язык | Источник | Назначение | Лицензия |
|---|---|---|---|
| RU | [Harrix/Russian-Nouns](https://github.com/Harrix/Russian-Nouns) (`russian_nouns.txt`) | Существительные в именительном падеже | MIT |
| RU | [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords) (`ru_50k.txt`, 2018) | Частотный рейтинг для разметки сложности | CC BY-SA 4.0 |
| EN | [arstgit/high-frequency-vocabulary](https://github.com/arstgit/high-frequency-vocabulary) (`30k.txt`) | 30 000 частых английских слов | MIT |
| EN | [skywind3000/lemma.en](https://github.com/skywind3000/lemma.en) (`lemma.en.txt`) | Базовые леммы английского языка | MIT |
| EN | [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords) (`en_50k.txt`, 2018) | Частотный рейтинг и дополнение до 50k | CC BY-SA 4.0 |

Что делает очистка:
1. Приводит к нижнему регистру и удаляет пробелы/мусор.
2. Оставляет только буквенные слова длиной 3–22 символа (для русского разрешён один дефис).
3. Удаляет предлоги, местоимения, союзы и стоп-слова.
4. Удаляет дубликаты и сортирует слова по частоте употребления.
5. Разбивает данные на SQL-батчи по 2 500 строк (`INSERT` по 100 строк за запрос), чтобы без проблем загружаться в **Cloudflare D1**.

---

## 2. Схема Cloudflare D1 (почему быстро и бесплатно)

Миграция `apps/worker/migrations/0001_create_words.sql`:

```sql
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
```

Вместо медленного `ORDER BY RANDOM()` (который перечитывает всю таблицу на 50 000 строк и быстро тратит бесплатный лимит чтений D1), каждому слову присваивается плотный номер `seq_id` от `1` до `50 000`.  
Durable Object комнаты выбирает **150 случайных `seq_id`** по первичному ключу за одно обращение — это минимальный расход лимитов D1 и **0 мс задержки** при нажатии «Скип» и «Засчёт».

---

## 3. Как установить базу локально

Если вы только склонировали репозиторий, словари уже лежат в `data/words/`. Просто создайте SQL-батчи и залейте их в локальный D1:

```bash
npm run words:batches
npm run words:seed:local
```

Чтобы пересобрать словари заново из интернета:

```bash
npm run words:build
npm run words:seed:local
```

Проверка: запустите `npm run dev:worker` и откройте http://127.0.0.1:8787/api/health — должно вернуться:

```json
{
  "ok": true,
  "words": { "ru": 50000, "en": 50000 }
}
```

---

## 4. Как загрузить базу слов в облачный Cloudflare D1

1. Авторизуйтесь в Cloudflare CLI:
   ```bash
   cd apps/worker
   npx wrangler login
   ```
2. Создайте базу данных D1:
   ```bash
   npx wrangler d1 create alias-words
   ```
3. Скопируйте выданный `database_id` и вставьте его в `apps/worker/wrangler.jsonc`:
   ```jsonc
   "d1_databases": [
     {
       "binding": "DB",
       "database_name": "alias-words",
       "database_id": "ВАШ-UUID-ЗДЕСЬ",
       "migrations_dir": "migrations"
     }
   ]
   ```
4. Вернитесь в корень репозитория, сгенерируйте SQL-батчи и загрузите все 100 000 слов в продакшн D1:
   ```bash
   cd ../..
   npm run words:batches
   npm run words:seed:remote
   ```
   Скрипт сам применит миграции, прольёт все 42 SQL-файла по очереди и выведет итоговый `COUNT(*)` для `ru` и `en`.

---

## 5. Как добавить или полностью заменить словарь своими словами

Подготовьте текстовый файл UTF-8 (одно слово на строку, либо `слово<TAB>сложность` где сложность `1`, `2` или `3`):

```text
программист	1
нейросеть	1
деплой	2
рефакторинг	2
```

### Вариант А — дополнить базовые словари (50k + ваши слова)
```bash
node scripts/words/build-words.mjs --custom-ru ./my_ru.txt --custom-en ./my_en.txt --max-ru 55000 --max-en 55000
npm run words:seed:remote
```

### Вариант Б — полностью заменить словарь своим списком
```bash
node scripts/words/build-words.mjs --custom-ru ./my_ru.txt --replace-ru
npm run words:seed:remote
```

### Вариант В — отредактировать `data/words/ru.txt` или `en.txt` вручную
После ручного редактирования выполните:
```bash
npm run words:batches
npm run words:seed:local   # или words:seed:remote
```

---

## 6. English Quick Reference

- Ready-to-use word lists: `data/words/ru.txt` (50,000 Russian nouns) and `data/words/en.txt` (50,000 English words).
- Rebuild from open sources: `npm run words:build`.
- Regenerate SQL batches from local files: `npm run words:batches`.
- Seed local D1: `npm run words:seed:local`.
- Seed production D1: create DB with `npx wrangler d1 create alias-words`, update `database_id` in `apps/worker/wrangler.jsonc`, then run `npm run words:seed:remote`.
- Customize with your own UTF-8 list: pass `--custom-ru <file>`, `--custom-en <file>`, `--replace-ru`, or `--replace-en` to `scripts/words/build-words.mjs`.
