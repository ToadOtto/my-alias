# Пошаговый гайд по деплою (Cloudflare + Vercel)

Приложение состоит из двух частей, которые отлично работают на бесплатных тарифах:
1. **Бэкенд + комнаты + база слов** → **Cloudflare Workers + Durable Objects (SQLite) + D1** (`apps/worker`)
2. **Веб-интерфейс** → **Vercel (Next.js)** (`apps/web`)

---

## Шаг 1. Залейте репозиторий на GitHub

```bash
git add .
git commit -m "Initial commit: My Alias multiplayer game"
git branch -M main
git remote add origin https://github.com/<ВАШ_НИК>/my.alias.git
git push -u origin main
```

---

## Шаг 2. Настройка и деплой Cloudflare Worker + D1

1. Установите зависимости в корне (если ещё не делали):
   ```bash
   npm install
   ```
2. Войдите в аккаунт Cloudflare:
   ```bash
   cd apps/worker
   npx wrangler login
   ```
3. Создайте базу данных D1:
   ```bash
   npx wrangler d1 create alias-words
   ```
   Скопируйте `database_id` из вывода и пропишите его в `apps/worker/wrangler.jsonc`:
   ```jsonc
   "d1_databases": [
     {
       "binding": "DB",
       "database_name": "alias-words",
       "database_id": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
       "migrations_dir": "migrations"
     }
   ]
   ```
4. Вернитесь в корень, сгенерируйте SQL-батчи и загрузите 100 000 слов в облачный D1:
   ```bash
   cd ../..
   npm run words:batches
   npm run words:seed:remote
   ```
5. Задеплойте Worker:
   ```bash
   npm run deploy:worker
   ```
   В конце вы получите URL вашего сервера, например:
   ```text
   https://alias-worker.<ваш-поддомен>.workers.dev
   ```
6. Проверьте работоспособность, открыв в браузере:
   `https://alias-worker.<ваш-поддомен>.workers.dev/api/health`  
   Ответ должен содержать `"ok": true` и количество слов (`"ru": 50000, "en": 50000`).

> **Примечание о бесплатном тарифе Cloudflare Free**:  
> В `wrangler.jsonc` указан `new_sqlite_classes = ["AliasRoom"]`, а в `room.ts` используется WebSocket Hibernation API — оба механизма официально доступны на бесплатном тарифе Workers Free.

---

## Шаг 3. Деплой фронтенда на Vercel

1. Перейдите в [Vercel Dashboard](https://vercel.com/new) и импортируйте ваш GitHub-репозиторий.
2. В настройках проекта укажите:
   - **Framework Preset**: `Next.js`
   - **Root Directory**: `apps/web`
   - **Build Command**: оставить по умолчанию (`next build`)
   - **Environment Variables**:
     - `NEXT_PUBLIC_WORKER_URL` = `https://alias-worker.<ваш-поддомен>.workers.dev` *(без слеша на конце!)*
3. Нажмите **Deploy**. После сборки вы получите URL сайта, например `https://my-alias.vercel.app`.

---

## Шаг 4. Настройте CORS на Cloudflare Worker

Откройте `apps/worker/wrangler.jsonc` и добавьте ваш домен Vercel в `ALLOWED_ORIGINS` (через запятую):

```jsonc
"vars": {
  "ALLOWED_ORIGINS": "https://my-alias.vercel.app,http://localhost:3000"
}
```

Если хотите также разрешить preview-ссылки Vercel, добавьте `https://*.vercel.app`:

```jsonc
"ALLOWED_ORIGINS": "https://my-alias.vercel.app,https://*.vercel.app,http://localhost:3000"
```

Повторно задеплойте Worker:

```bash
npm run deploy:worker
```

---

## Шаг 5. Проверка в бою

1. Откройте `https://my-alias.vercel.app`.
2. Убедитесь, что под заголовком отображаются счётчики словаря (`RU: 50 000 слов`, `EN: 50 000 слов`).
3. Создайте комнату, откройте ссылку-приглашение на телефоне или в режиме инкогнито.
4. Проверьте, что:
   - оба игрока появляются в лобби и могут переходить между командами;
   - хост меняет время хода, очки для победы, штраф за «Скип» и язык словаря;
   - во время раунда слово и кнопки **«Скип» / «Засчёт»** видит только ведущий;
   - по окончании таймера открывается экран проверки слов и начисляются очки.

---

## Частые вопросы / Troubleshooting

- **Ошибка «Сервер комнат сейчас недоступен»**: проверьте, что `NEXT_PUBLIC_WORKER_URL` указывает на `https://...workers.dev` без `/` на конце, и сделайте Redeploy на Vercel после изменения переменных окружения.
- **Комната запускается с мини-словарём (40 слов)**: не была выполнена команда `npm run words:seed:remote` или в `wrangler.jsonc` остался тестовый `database_id` (`00000000-...`).
- **Не обновляются типы Cloudflare после правки `wrangler.jsonc`**: запустите `npm -w apps/worker run types` (`wrangler types`).
