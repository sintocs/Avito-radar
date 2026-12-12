# Архитектура Авито Радар

## Общая схема

```
┌──────────────────────────────────────────────────────────────┐
│ UI: Next.js App Router (src/app, src/components)              │
│ серверные компоненты импортируют сервисы напрямую             │
└───────────────┬──────────────────────────────┬────────────────┘
                │                              │
        ┌───────▼─────────┐            ┌───────▼──────────────┐
        │ services/catalog│            │ services/            │
        │ searchListings  │            │ saved-searches       │
        │ getListingDetail│            │ notifications        │
        │ getSellerProfile│            └───────┬──────────────┘
        └───────┬─────────┘                    │
                │                              │
   ┌────────────▼─────────────┐       ┌────────▼─────────────┐
   │ analysis/*               │       │ repositories/        │
   │ query-parser             │       │ demo-store (JSON)    │
   │ relevance                │       │ (Prisma — next step) │
   │ price / description      │       └──────────────────────┘
   │ photos / listing-score   │
   │ review-fraud             │
   │ seller-trust             │
   └────────────┬─────────────┘
                │
   ┌────────────▼─────────────┐       ┌──────────────────────┐
   │ data/load.ts             │       │ providers/           │
   │ demo → fixtures          │       │ ListingProvider      │
   │ database → Prisma        │       │ Demo / Avito         │
   └──────────────────────────┘       └──────────────────────┘
```

## Слои

### 1. UI

`src/app` и `src/components` — зона фронтенда. UI не вызывает анализаторы напрямую: только сервисы (`src/server/services/catalog.ts`, `saved-searches.ts`) или REST API (`src/app/api/**`). Контракт — `src/lib/types.ts`.

### 2. Сервисы

- `searchListings(filters)` — единственная точка поиска:
  1. `parseQuery(q)` — NL → ключевые слова и ограничения.
  2. Явные URL-фильтры имеют приоритет над распознанными из текста.
  3. Hard-фильтры: цена, город/радиус (haversine), состояние, категория, доставка, рейтинг, дата, релевантность.
  4. Анализ каждого объявления; анализ продавца кэшируется в рамках запроса.
  5. Сортировка, пагинация по 12, сводка и фасеты по всей отфильтрованной выдаче.
- `getListingDetail(id, q?)` — анализ карточки; с `q` relevance/балл совпадают с поиском, без `q` — нейтральная релевантность.
- `getSellerProfile(id)` — продавец + отзывы + все его объявления с анализом.
- `getFeaturedListing()` — витрина.
- `getCatalogMeta()` — количества для UI.

### 3. Анализаторы

Все анализаторы **детерминированные** и не зависят от сети/БД. Время передаётся параметром `now` (по умолчанию `new Date()`), что позволяет тестировать без flaky-эффектов.

| Модуль | Ответственность |
| --- | --- |
| `query-parser.ts` | Синонимы, цены («до 45к», «45 тыс», «от 30 000», «бюджет 40к»), состояние, город, категория, стоп-слова, `notes` |
| `relevance.ts` | Совпадение токенов в заголовке/характеристиках/описании, score 0–100, `matchedTerms` / `missingTerms`, строгие модельные токены |
| `price.ts` | `marketPrice` или медиана похожих, `deltaPercent`, уровень, score, `sampleSize` |
| `description.ts` | Полнота, обязательные характеристики по категории, подозрительные фразы, копирование по 3-shingle Jaccard |
| `photos.ts` | Количество фото, несоответствие меток категории |
| `listing-score.ts` | 6 компонентов, веса `TRUST_WEIGHTS`, итог, уровень, объяснения, предупреждения |
| `review-fraud.ts` | 10 сигналов, `riskScore` 0–100, факторы с impact/evidence, positiveSignals, дисклеймер |
| `seller-trust.ts` | Индекс 0–100, факторы, распределение, средний рейтинг, штраф за риск накрутки |
| `text.ts` | Нормализация, токенизация, стемминг, шинглы, Jaccard |
| `synonyms.ts` | Группы синонимов и категорийные подсказки |

#### Релевантность как hard-фильтр

- Если в запросе есть модельные токены с цифрами (`13`, `256`, `m2`, `v15`, `1000xm5`), они обязаны присутствовать в заголовке или характеристиках.
- Хотя бы один буквенный токен (бренд/модель) должен быть в заголовке.
- Итоговый score < 30 → объявление отсекается.
- Запрос только по категории («смартфон») даёт пустой список ключевых слов: работает категорийный фильтр, релевантность нейтральная.

### 4. Источники данных

`src/server/data/load.ts`:

- `DATA_MODE=demo` → `getDemoDataset()` (63 объявления, 7 продавцов, 148 отзывов; даты относительны моменту старта процесса). Линейка: 36 MacBook (M1–M5, 30 в Москве, включая неполный Air 13), 16 iPhone (12, модели 13–17 включая Pro/Pro Max, Air), 5 городов.
- `DATA_MODE=database` → `loadDatabaseCatalog()` через Prisma.

`src/server/providers/*` — архитектура для внешних источников. `ListingProvider` описывает поиск, продавца и отзывы. `DemoProvider` оборачивает фикстуры, `AvitoProvider` — официальный API. Провайдеры не используются в demo-пайплайне поиска; это точка расширения.

### 5. Prisma

Модели: `User`, `OtpChallenge`, `SavedSearch`, `Notification`, `Seller`, `Listing`, `Review`, `RatingSnapshot`, `PriceBenchmark`. Изображения хранятся в `Listing.imageUrls Json`, характеристики — `Json`, enum-поля — строками (совместимо с контрактом TypeScript).

Индексы: `Listing(category, price)`, `Listing(publishedAt)`, `Listing(sellerId)`, `Listing(city)`, `Review(sellerId, publishedAt)`, `Review(publishedAt)`, `Notification(userId, createdAt)`, `SavedSearch(userId, createdAt)`.

Миграции: `prisma/migrations/20260101000000_init`. Seed пересоздаёт каталог в транзакции и не трогает пользователей.

### 6. Авторизация

- OTP challenge: `randomInt` 6 цифр, salt 16 байт, `sha256(salt:code)`, TTL 10 мин, 5 попыток, одноразовость.
- Session token: base64url(JSON payload) + HMAC-SHA256. Проверка подписи `timingSafeEqual`, проверка `exp`. Cookie `ar_session` HttpOnly/SameSite=Lax/30 дней.
- Demo-пользователь хранится в `.data/demo-state.json`; id детерминирован от email (`usr_<sha256>`), паролей нет.

### 7. Сохранённые поиски и уведомления

`services/saved-searches.ts` → `repositories/demo-store.ts`:

- JSON читается/пишется атомарно (temp + rename), сериализация мутаций через очередь.
- При ошибке записи — fallback в память процесса с предупреждением в консоль.
- Лимит 20 поисков на пользователя, заголовок строится из q + ключевых фильтров.
- Первое сохранение создаёт system-уведомление.

### 8. Фоновые задачи

`jobs/refresh.ts` обходит notify-поиски: throttle 30 минут, дедупликация уведомлений 24 часа, обновление `lastCheckedAt`/`newMatchesCount`. В demo `newMatchesCount` — число совпадений на последней проверке, а не «непрочитанные новые»; уведомление помечается как демо-проверка. Cron-роут защищён `CRON_SECRET`; `scripts/worker.ts` — локальный loop.

## Поток поискового запроса

```
GET /api/search?q=iPhone+13&maxPrice=45000
  → rate limit (60/мин)
  → parseSearchFilters (zod-подобная нормализация URL)
  → searchListings
      → parseQuery
      → отбор кандидатов
      → evaluateRelevance (hard filter)
      → sellerAnalysis (кэш на запрос)
      → analyzeListing (relevance + price + description + photos + freshness)
      → sort + paginate
      → summary + facets
  → JSON / SearchResult
```

## Безопасность

- Все API-ответы с приватными данными — `Cache-Control: no-store`.
- Ошибки — единый `{error:{code,message,details?}}`, без стектрейсов.
- Rate limit — token bucket in-memory по IP.
- `TRUST_PROXY=false` по умолчанию: `X-Forwarded-For`/`X-Real-IP` не используются, ключ `local`. За доверенным прокси — `TRUST_PROXY=true` и очистка XFF на edge; иначе клиент подменит IP и обойдёт лимит.
- Cron secret — timing-safe сравнение.
- Никаких секретов в клиентском бандле; demo-код OTP отдаётся только при `DEMO_MODE=true`.

## Масштабирование (production)

1. Rate limit → Redis (`INCR`/TTL или bucket-скрипт).
2. OTP-challenges → Redis/PostgreSQL с TTL.
3. Пользователи/поиски/уведомления → Prisma-репозитории.
4. Email → SMTP/Resend адаптер, письмо с кодом.
5. Несколько инстансов → общий кэш sellerAnalysis (Redis) при необходимости.
6. За прокси — `TRUST_PROXY=true` + санитайзинг XFF на edge; при multi-instance rate limit/OTP переносятся в Redis.
7. Наблюдаемость: structured logs, метрики времени поиска, алерты на 5xx/429.
