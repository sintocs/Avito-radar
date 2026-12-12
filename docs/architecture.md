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
   │ query-parser             │       │ getStore()           │
   │ relevance                │       │ demo-store (JSON)    │
   │ price / description      │       │ PrismaStore (PG)     │
   │ photos / listing-score   │       └──────────────────────┘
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
- `DATA_MODE=database` → `loadDatabaseCatalog()` через Prisma; пользовательские данные (User/SavedSearch/Notification) также идут через `PrismaStore` из `getStore()`.

`src/server/providers/*` — источники объявлений. `ListingProvider` описывает поиск, продавца и отзывы. `DemoProvider` оборачивает фикстуры, `AvitoProvider` — официальный API. При `USE_AVITO_PROVIDER=true` `getListingProvider()` возвращает `CachedListingProvider(AvitoProvider)`, и каталог идёт в provider-путь; без флага — demo/database. Официальный API не вызывается в demo/tests.

### 5. Prisma

Модели: `User`, `OtpChallenge`, `SavedSearch`, `Notification`, `Seller`, `Listing`, `Review`, `RatingSnapshot`, `PriceBenchmark`. Изображения хранятся в `Listing.imageUrls Json`, характеристики — `Json`, enum-поля — строками (совместимо с контрактом TypeScript).

Поля production-хранилища: `User.welcomeSentAt` (одноразовый welcome), `SavedSearch.seenListingIds` (просмотренные ID для refresh), `Listing.externalId` (ID у внешнего провайдера, unique). У демо-лотов `externalId = null`.

Индексы: `Listing(category, price)`, `Listing(publishedAt)`, `Listing(sellerId)`, `Listing(city)`, `Listing.externalId` (unique), `Review(sellerId, publishedAt)`, `Review(publishedAt)`, `Notification(userId, createdAt)`, `SavedSearch(userId, createdAt)`.

Миграции: `20260101000000_init` и `20260102000000_production_store`. Seed пересоздаёт каталог в транзакции и не трогает пользователей.

### 6. Авторизация

- OTP challenge: `randomInt` 6 цифр, salt 16 байт, `sha256(salt:code)`, TTL 10 мин, 5 попыток, одноразовость. Хранилище: Redis hash `ar:otp:<id>` при `REDIS_URL`, иначе in-memory Map. При настроенном, но недоступном Redis — `OtpStorageUnavailableError` → 503, без молчаливого fallback.
- Session token: base64url(JSON payload) + HMAC-SHA256. Проверка подписи `timingSafeEqual`, проверка `exp`. Cookie `ar_session` HttpOnly/SameSite=Lax/30 дней.
- Email OTP: Resend при `RESEND_API_KEY`, иначе SMTP; `EMAIL_FROM` обязателен. Письмо содержит только код и срок; секреты/код не логируются.
- Пользователь: demo — `.data/demo-state.json` (id `usr_<sha256(email)>`), database — `PrismaStore` (id `usr_<uuid>`); паролей нет.

### 7. Сохранённые поиски и уведомления

`services/saved-searches.ts` → `getStore()` → `demo-store.ts` или `prisma-store.ts`:

- `StoreContract` — общий контракт User/SavedSearch/Notification репозиториев.
- `getStore()` выбирает реализацию по `DATA_MODE` и кэширует её; PrismaStore не импортирует Prisma в runtime и подключает клиент лениво.
- Demo: JSON читается/пишется атомарно (temp + rename), сериализация мутаций через очередь; при ошибке записи — fallback в память.
- Prisma: все выборки/обновления/удаления saved search и notifications ограничены `userId` (IDOR), `filters` JSON маппится в `SearchFilters`, даты — в ISO.
- Лимит 20 поисков на пользователя, заголовок строится из q + ключевых фильтров.
- Первое сохранение создаёт system-уведомление; `welcomeSentAt`/атомарный `updateMany` защищает от дублей.
- `seenListingIds` инициализируется baseline текущих совпадений при создании поиска; refresh сравнивает `externalId ?? id`.

### 8. Фоновые задачи

`jobs/refresh.ts` обходит notify-поиски: throttle 30 минут, `collectMatchingListings` (provider — с bypass кэша), diff по `externalId ?? id` с `seenListingIds`, одно уведомление о новых, обновление `lastCheckedAt`/`newMatchesCount`. Пустой seen — baseline без уведомления. Cron-роут защищён `CRON_SECRET`; `scripts/worker.ts` — локальный loop.

### 10. Provider pipeline и кэш

- `collectMatchingListings` — общая точка: demo/database или provider-окно, фильтры, анализаторы, сортировка; `searchListings` режет страницу, refresh/baseline берут все совпадения.
- Provider-окно: до `PROVIDER_MAX_PAGES` страниц, дедуп по `externalId ?? id`, остановка на пустой/повторяющейся странице. Локальные total/facets ограничены окном.
- `CachedListingProvider` кэширует страницы через `JsonCache` (`ar:cache:`, TTL `PROVIDER_CACHE_TTL_SECONDS`), `bypassCache` идёт в сеть.
- `JsonCache`: Redis `SET/GET` при `REDIS_URL`, иначе in-memory; ошибка Redis → память + warning.
- `marketPrice` для provider-лотов без цены — медиана title-token overlap ≥0.5 (min 3), кэш `MARKET_CACHE_TTL_SECONDS`.
- `provider-registry.ts` хранит последние 500 объявлений/продавцов/отзывов 10 минут для карточек/профилей; multi-instance registry не общий.
- Ошибки seller endpoint → stub (rating 0, no reviews); ошибка поиска провайдера пробрасывается (503 при неконфигурированном).

### 9. Redis и email

- `src/server/redis/client.ts` — ленивый singleton ioredis при `REDIS_URL`, без URL соединение не создаётся. `enableOfflineQueue: false`, таймауты, error-listener.
- Rate limit — Redis fixed-window Lua (`INCR`+`PEXPIRE`), ключи `ar:rl:<limit>:<window>:<bucket>`. Ошибка Redis → in-memory fallback с однократным предупреждением.
- OTP — Redis hash `ar:otp:<id>`, TTL 10 мин, атомарный инкремент попыток Lua, удаление при успехе/лимите. Ошибка Redis → `OtpStorageUnavailableError`.
- Email — `src/server/email/*`: Resend (fetch, таймаут 10с) или SMTP (nodemailer, таймауты). Шаблон без внешних ресурсов; только код/срок. Ошибки маппятся в 502/503.
- Клиенты вынесены в `serverExternalPackages`; в demo/build сетевых подключений нет.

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
- Rate limit — Redis fixed-window по IP при `REDIS_URL`, иначе in-memory token bucket; при ошибке Redis — fallback в память и однократное предупреждение.
- `TRUST_PROXY=false` по умолчанию: `X-Forwarded-For`/`X-Real-IP` не используются, ключ `local`. За доверенным прокси — `TRUST_PROXY=true` и очистка XFF на edge; иначе клиент подменит IP и обойдёт лимит.
- Cron secret — timing-safe сравнение.
- Никаких секретов в клиентском бандле; demo-код OTP отдаётся только при `DEMO_MODE=true`.

## Масштабирование (production)

1. Redis (`REDIS_URL`) обязателен для multi-instance rate limit и OTP.
2. SMTP/Resend + `EMAIL_FROM` обязательны для production OTP.
3. Несколько инстансов → общий кэш sellerAnalysis (Redis) при необходимости.
4. За прокси — `TRUST_PROXY=true` + санитайзинг XFF на edge.
5. Наблюдаемость: structured logs, метрики времени поиска, алерты на 5xx/429.
6. Живой smoke PostgreSQL/Redis/email/Avito перед production.
