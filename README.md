# Авито Радар

Веб-сервис поиска объявлений Avito с объяснимым анализом объявления, продавца и вероятности накрутки отзывов.

> **Демо по умолчанию.** Проект запускается без PostgreSQL, Docker и внешних API: каталог, продавцы и отзывы берутся из реалистичных фикстур. Это основная проверенная конфигурация MVP.

## Что умеет

- Ищет по естественному языку: «iPhone 13 до 45 000 рублей», «айфон 13 256 гб до 45к», «MacBook Air M2 новый», «PlayStation 5 от 40 000».
- Применяет URL-фильтры: цена, город и радиус (haversine), состояние, категория, доставка, рейтинг продавца, дата публикации.
- Сортирует по релевантности, цене, продавцу, новизне и безопасности отзывов.
- Считает итоговый балл объявления из 6 компонентов с весами **30 / 20 / 25 / 10 / 5 / 10**.
- Объясняет каждый сигнал: релевантность, цена относительно рынка, качество описания, фотографии, свежесть, надёжность продавца.
- Оценивает **вероятность** накрутки отзывов по 10+ сигналам (шаблоны, всплеск, новые аккаунты, перекос оценок, отсутствие негатива и т. д.).
- Считает индекс доверия продавца и отдельно показывает, что именно его снижает.
- Показывает демо-сценарии: надёжный продавец, высокий/средний риск накрутки, низкий рейтинг с честными отзывами, подозрительно дешёвый iPhone, скопированное описание, неполные характеристики, несоответствие фото.
- Email OTP без паролей, сохранённые поиски и уведомления.

## Быстрый старт (demo)

```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS / Linux
cp .env.example .env

npm install
npm run dev
```

`.env` не коммитится: в репозитории только `.env.example` с безопасными плейсхолдерами.

Откройте `http://localhost:3000`.

Вход в аккаунт:

1. Введите любой email на странице `/login`.
2. API вернёт `demoCode` — в демо-режиме он показывается в интерфейсе.
3. Введите 6-значный код. Создаётся HttpOnly cookie `ar_session` на 30 дней.

Пример поиска: `iPhone 13 до 45 000 ₽` — в выдаче будет чистый вариант и подозрительно дешёвый iPhone 13 с предупреждениями.

## Скрипты

| Команда | Что делает |
| --- | --- |
| `npm run dev` | Next.js dev-сервер |
| `npm run build` | `prisma generate` + production-сборка Next.js |
| `npm run start` | Запуск production-сборки |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest, тесты без БД и сети |
| `npm run db:generate` | Генерация Prisma Client |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:deploy` | `prisma migrate deploy` (production) |
| `npm run db:push` | `prisma db push` без миграций |
| `npm run db:seed` | Заполнение БД демо-каталогом |
| `npm run worker` | Фоновый обход сохранённых поисков |

## Архитектура

```
UI (App Router, серверные компоненты)
        │
        ├── src/server/services/catalog.ts     — поиск, карточка, продавец, мета
        ├── src/server/services/saved-searches.ts — поиски, уведомления
        │
        ├── src/server/analysis/*              — детерминированные анализаторы
        │     query-parser, relevance, price, description,
        │     photos, listing-score, review-fraud, seller-trust
        │
        ├── src/server/data/load.ts            — demo-фикстуры или Prisma
        ├── src/server/demo/data.ts            — 22 объявления, 7 продавцов, 148 отзывов
        ├── src/server/providers/*             — ListingProvider / Demo / Avito (официальный API)
        └── src/server/auth/*, repositories/*  — OTP, сессия, demo file-store
```

Подробнее — [`docs/architecture.md`](docs/architecture.md).

### Режимы данных

| `DATA_MODE` | Источник каталога | БД нужна |
| --- | --- | --- |
| `demo` (по умолчанию) | `src/server/demo/data.ts` | нет |
| `database` | Prisma + PostgreSQL | да |

Сохранённые поиски и уведомления в MVP всегда используют demo file-store (`.data/demo-state.json`, атомарная запись, fallback в память). Prisma-модели для них уже описаны — это следующий шаг миграции.

## PostgreSQL (опционально)

```bash
docker compose up -d
```

В `.env`:

```env
DATABASE_URL="postgresql://avito:avito@localhost:5432/avito_radar?schema=public"
DATA_MODE=database
```

Затем:

```bash
npx prisma generate
npx prisma migrate deploy   # или npm run db:push для локального прототипа
npm run db:seed
npm run dev
```

`prisma/seed.ts` пересоздаёт только каталог (продавцов, объявления, отзывы, снапшоты, бенчмарки) и не удаляет пользователей. Сид идемпотентен по результату.

Режим `database` реализован, но основная проверенная конфигурация MVP — `demo`; перед production его нужно прогнать на реальной БД.

## Переменные окружения

| Переменная | Назначение | Demo-дефолт |
| --- | --- | --- |
| `DEMO_MODE` | `true` — OTP-код возвращается в API | `true` |
| `DATA_MODE` | `demo` / `database` | `demo` |
| `DATABASE_URL` | PostgreSQL для Prisma | локальный docker-compose |
| `AUTH_SECRET` | HMAC-секрет сессионной cookie (>=16 символов) | dev-значение |
| `CRON_SECRET` | Bearer/query-секрет для `/api/cron/refresh` | dev-значение |
| `DEMO_STATE_PATH` | Путь к JSON demo-хранилища | `.data/demo-state.json` |
| `USE_AVITO_PROVIDER` | Включает `AvitoProvider` (официальный API) | `false` |
| `TRUST_PROXY` | Доверять `X-Forwarded-For`/`X-Real-IP` только за доверенным прокси | `false` |
| `NEXT_PUBLIC_SITE_URL` | Канонический URL сайта для metadata | `http://localhost:3000` |
| `AVITO_API_BASE_URL` | Base URL официального API | пусто |
| `AVITO_SEARCH_PATH` | Путь поиска (по партнёрскому соглашению) | `/search` |
| `AVITO_OAUTH_PATH` | Путь OAuth2 token endpoint | `/token` |
| `AVITO_CLIENT_ID` / `AVITO_CLIENT_SECRET` | OAuth2 client_credentials | пусто |
| `WORKER_INTERVAL_MS` | Интервал воркера | `1800000` (30 мин) |
| `SMTP_URL` | Зарезервировано под email-адаптер | пусто |

Секреты не коммитятся: `.env` в `.gitignore`, в репозитории есть только `.env.example`.

## Интеграция с Avito

Используются **только официальные способы доступа**: OAuth2 `client_credentials`, настраиваемый base URL и путь поиска. Публичного поискового API у Avito нет — доступ к поиску оформляется партнёрским соглашением. В проекте **нет** scraping, обхода CAPTCHA, прокси и эмуляции браузера.

`AvitoProvider` (`src/server/providers/avito/provider.ts`):

- получает и кэширует access token;
- таймаут запроса 10 секунд;
- на 401 сбрасывает токен и повторяет запрос один раз;
- 429 возвращает `retryAfterSeconds`, 5xx — понятную ошибку;
- маппит ответ в контракт `Listing`;
- если не настроен — бросает `ProviderNotConfiguredError`, а не падает молча.

> На текущем этапе `AvitoProvider` **не подключён к поисковому пайплайну** `searchListings`: `USE_AVITO_PROVIDER=true` только выбирает провайдера через `getListingProvider()`. Реальный поиск заработает после оформления партнёрского доступа и фиксации endpoint'ов. Демо и `DATA_MODE=database` работают без Avito.

Подробности и ограничения — [`docs/avito-integration.md`](docs/avito-integration.md).

## Авторизация

- `POST /api/auth/request-code` — создать challenge: 6 цифр, TTL 10 минут, максимум 5 попыток.
- Хранится только `sha256(salt + code)`, сам код — никогда.
- `POST /api/auth/verify-code` — проверить код, создать/найти пользователя, выдать подписанную HMAC-SHA256 cookie `ar_session` (HttpOnly, SameSite=Lax, 30 дней, Secure в production).
- `POST /api/auth/logout`, `GET /api/auth/me`.
- Пароли и лишние ПДн не хранятся; email — минимально необходимое.

В `DEMO_MODE=true` API возвращает `demoCode` для UI. В production отправка писем пока не подключена: запрос кода честно отвечает `503 EMAIL_DELIVERY_UNAVAILABLE`.

OTP-challenges и rate-limit живут в памяти процесса. Для multi-instance production нужен Redis/БД — см. [`docs/architecture.md`](docs/architecture.md).

## REST API

Единый формат ошибки:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Проверьте параметры запроса.", "details": [] } }
```

| Метод | Путь | Описание |
| --- | --- | --- |
| GET | `/api/search` | Поиск: те же параметры, что `SearchFilters` |
| GET | `/api/listings/[id]?q=` | Карточка с полным анализом; `q` сохраняет балл поисковой выдачи |
| GET | `/api/sellers/[id]` | Профиль продавца, отзывы, объявления |
| POST | `/api/auth/request-code` | Запросить OTP |
| POST | `/api/auth/verify-code` | Проверить OTP, войти |
| POST | `/api/auth/logout` | Выйти |
| GET | `/api/auth/me` | Текущий пользователь или `null` |
| GET/POST | `/api/saved-searches` | Список / создание (auth) |
| PATCH/DELETE | `/api/saved-searches/[id]` | Уведомления / удаление (auth) |
| GET | `/api/notifications` | Уведомления (auth) |
| POST | `/api/notifications/read` | Отметить все или `ids` |
| GET | `/api/health` | Режим, uptime, версия, checks |
| GET/POST | `/api/cron/refresh` | Проверка сохранённых поисков |

Примеры и полные схемы — [`docs/api.md`](docs/api.md).

Лимиты (in-memory token bucket по IP): поиск 60/мин, запрос OTP 5/10 мин, проверка OTP 10/10 мин, мутации 20/мин, cron 10/мин. При превышении — `429` + `Retry-After`.

## Методология оценки объявления

`overallScore = round(Σ(score_i × weight_i / 100))`

| Компонент | Вес | Что учитывается |
| --- | --- | --- |
| Релевантность | 30 | Совпадение ключевых слов в заголовке (1.0), характеристиках (0.9), описании (0.55); модельные номера (`13`, `256`, `m2`, `v15`) обязательны в заголовке/характеристиках |
| Цена | 20 | `marketPrice` или медиана похожих; `deltaPercent`; слишком низкая цена (< −35%) — предупреждение |
| Продавец | 25 | 65% индекса доверия + 35% «чистоты» отзывов (100 − риск накрутки) |
| Описание | 10 | Объём, обязательные характеристики категории, подозрительные фразы, копирование (shingle/Jaccard) |
| Свежесть | 5 | 100 / 96 / 90 / 80 / 65 / 50 / 35 / 20 баллов по возрасту объявления |
| Фотографии | 10 | Количество фото и несоответствие меток содержимого категории |

Уровни: `≥ 85` — отличный, `≥ 70` — хороший, `≥ 50` — требует проверки, иначе высокий риск.

Предупреждения содержат `code`, `severity`, `title`, `description`: `price_too_low`, `price_above_market`, `suspicious_phrases`, `duplicate_description`, `missing_specs`, `no_photos`, `photo_mismatch`, `seller_fraud_high`, `seller_fraud_medium`, `low_seller_rating`, `low_relevance`, `short_description`, `stale_listing`.

## Методология индекса доверия продавца

Индекс 0–100 складывается из:

- рейтинг — до 40 баллов: `clamp((rating − 3) / 2) × 40`;
- количество отзывов — до 15 (логарифмическая шкала);
- возраст профиля — до 15 (6 лет = максимум);
- активность и закрытые сделки — до 8;
- верификация и бизнес-аккаунт — до 7;
- доля негатива — до 10;
- чистота отзывов — до 5;
- штраф за риск накрутки — до −25 (`riskScore × 0.25`).

Уровни: `≥ 75` высокая надёжность, `≥ 58` средняя, иначе низкая. Поэтому продавец с рейтингом 3.9 и честными отзывами получает низкий индекс именно из-за рейтинга, а не из-за «накрутки».

## Методология риска накрутки отзывов

`riskScore` — сумма вкладов найденных сигналов, 0–100. Уровни: `< 30` низкий, `30–59` средний, `≥ 60` высокий.

Сигналы: повторяющиеся/шаблонные тексты (Jaccard по шинглам + шаблонные фразы), всплеск за 7 дней, авторы с 0–1 отзывом, аккаунты младше 30 дней, перекос в 5★, бимодальность, полное отсутствие негатива, противоречие текста и оценки, одинаковые интервалы между отзывами, искусственная активность за 30 дней.

Методика версионируется (`REVIEW_METHOD_VERSION = "review-heuristics-1.0"`). На чистых фикстурах негативные сигналы не срабатывают; это проверяется тестами.

> **Важно:** оценка вероятностная. Она указывает на признаки, а не доказывает накрутку или недобросовестность продавца.

## Фоновые задачи

- `src/server/jobs/refresh.ts` — обходит `notify=true` сохранённые поиски, throttle 30 минут, дедупликация уведомлений 24 часа, обновляет `lastCheckedAt`.
- `scripts/worker.ts` — локальный loop с graceful shutdown (`SIGINT`/`SIGTERM`): `npm run worker`.
- `GET/POST /api/cron/refresh` — защищён `CRON_SECRET` через `Authorization: Bearer`, `x-cron-secret` или `?secret=`.
- `vercel.json` содержит cron раз в 30 минут: Vercel автоматически добавляет `Authorization: Bearer $CRON_SECRET`, если переменная задана.

В demo новых объявлений физически не появляется, поэтому уведомление честно помечается как демо-проверка. `SavedSearch.newMatchesCount` в demo — число совпадений на последней проверке, а не количество непрочитанных новых; уведомления о проверках хранятся отдельно и дедуплицируются. В боевом режиме сюда подключается источник объявлений.

## Безопасность и приватность

- Нет паролей; OTP хранится только хешем, одноразовый, TTL 10 мин, 5 попыток.
- Сессия — HMAC-SHA256, HttpOnly, SameSite=Lax, Secure в production.
- Тела запросов и параметры `/api/search` валидируются zod/parse; ошибки не раскрывают внутренние детали.
- `TRUST_PROXY=false` по умолчанию: `X-Forwarded-For` не используется, подмена заголовка не обходит rate limit. За обратным прокси выставите `TRUST_PROXY=true` и очищайте XFF на edge.
- Секрет cron сравнивается timing-safe.
- Секреты не попадают в клиент; `.env` и `.data/` в `.gitignore`.
- Ссылки на Avito в демо — поисковые deeplink-заглушки, а не парсинг страниц.
- Rate limit in-memory не работает между инстансами — для production нужен Redis.

## Тесты

```bash
npm test
```

93 теста, без БД и сети: парсер запросов, строгая валидация `/api/search`, релевантность (включая strict Pro/Max/Slim/OLED), цена, описание/копирование, 6 компонентов и веса, review-fraud (чистые/средние/высокие данные и отдельные сигналы), seller trust, демо-каталог (фильтры, радиус, сортировки, пагинация, фасеты), HMAC-сессии, OTP, rate limit и защита от подмены XFF, refresh/dedupe/welcome.

```bash
npx tsc --noEmit
```

## Ограничения MVP

- Нет реальной отправки email (production OTP вернёт 503).
- Сохранённые поиски и уведомления — demo file-store, не Prisma.
- OTP-challenges и rate limit — в памяти процесса.
- `AvitoProvider` — готовый адаптер, но не подключён к поисковому пайплайну: для реального поиска нужно партнёрское соглашение и уточнение endpoint'ов.
- Анализ отзывов эвристический, без ML; это объяснимая вероятностная оценка.
- Демо-фото — SVG-заглушки; их отрисовка — зона UI.
- Каталог в `DATA_MODE=database` требует проверки на реальной PostgreSQL.

## Следующие шаги

1. Prisma-репозитории для пользователей, OTP, сохранённых поисков и уведомлений.
2. Redis для rate limit и распределённых OTP.
3. Email-адаптер (SMTP/Resend) с шаблоном письма.
4. Официальный Avito-провайдер: партнёрские endpoint'ы, синхронизация бенчмарков, фоновое обновление.
5. Больше категорий, ML-модель риска, A/B порогов.
6. E2E-тесты UI и Playwright-сценарии.

## Дисклеймеры

Оценки формируются автоматически на основе доступных данных объявления и публичных отзывов. Риск накрутки отзывов — вероятностная аналитическая оценка, а не доказательство недобросовестности продавца. Сервис не гарантирует достоверность объявлений, сохранность товара и безопасность сделки. Не переводите предоплату незнакомым продавцам. Данные Avito используются только через официальные API и разрешённые способы доступа; сервис не обходит CAPTCHA и технические ограничения.
