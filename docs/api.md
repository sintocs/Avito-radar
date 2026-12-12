# REST API

Базовый URL: `http://localhost:3000`. Все ответы — JSON. Приватные ответы отправляются с `Cache-Control: no-store`.

## Ошибки

Единый формат:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Проверьте параметры запроса.",
    "details": [{ "path": ["email"], "message": "Некорректный email." }]
  }
}
```

| HTTP | Код | Когда |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Невалидное тело/параметры |
| 400 | `INVALID_CODE` / `CODE_EXPIRED` / `INVALID_CHALLENGE` | OTP |
| 401 | `UNAUTHORIZED` | Нет/просрочена сессия или неверный cron-секрет |
| 403 | `FORBIDDEN` | Зарезервировано |
| 404 | `LISTING_NOT_FOUND` / `SELLER_NOT_FOUND` / `SAVED_SEARCH_NOT_FOUND` | Не найдено |
| 405 | `METHOD_NOT_ALLOWED` | Неподдерживаемый метод |
| 409 | `SAVED_SEARCH_LIMIT` | Больше 20 сохранённых поисков |
| 429 | `RATE_LIMITED` / `TOO_MANY_ATTEMPTS` | Лимит запросов/попыток |
| 500 | `INTERNAL_ERROR` | Внутренняя ошибка |
| 503 | `EMAIL_DELIVERY_UNAVAILABLE` / `CRON_NOT_CONFIGURED` / `PROVIDER_NOT_CONFIGURED` | Функция не настроена |

## Лимиты

| Bucket | Лимит | Заголовки |
| --- | --- | --- |
| `/api/search` | 60/мин на IP | 200: `X-RateLimit-Limit`, `X-RateLimit-Remaining`; 429: `Retry-After` |
| `/api/listings/[id]`, `/api/sellers/[id]` | 60/мин на IP | 200: `X-RateLimit-Limit`, `X-RateLimit-Remaining`; 429: `Retry-After` |
| `POST /api/auth/request-code` | 5/10 мин на IP | 429: `Retry-After` |
| `POST /api/auth/verify-code` | 10/10 мин на IP | 429: `Retry-After` |
| Мутации (saved/notifications) | 20/мин на IP | 429: `Retry-After` |
| Cron | 10/мин на IP | 429: `Retry-After` |

In-memory; в multi-instance production нужен Redis.

IP-ключ: при `TRUST_PROXY=false` (по умолчанию) `X-Forwarded-For`/`X-Real-IP` игнорируются, все прямые клиенты получают ключ `local`. За доверенным прокси выставите `TRUST_PROXY=true` и очищайте XFF на edge, иначе первый валидный IP из `X-Forwarded-For` (fallback `X-Real-IP`) небезопасен.

---

## Поиск

### `GET /api/search`

Query-параметры соответствуют `SearchFilters` (`src/lib/types.ts`):

| Параметр | Тип | Пример |
| --- | --- | --- |
| `q` | string | `iPhone 13 до 45 000` |
| `minPrice`, `maxPrice` | integer | `30000`, `45000` |
| `city` | один из `CITY_OPTIONS` | `Москва` |
| `radiusKm` | `0 \| 25 \| 50 \| 100 \| 250` | `50` |
| `condition` | `new \| like_new \| good \| used \| for_parts` | `good` |
| `category` | `smartphones \| laptops \| gaming \| audio \| tablets \| appliances \| bikes \| photo \| watches \| other` | `smartphones` |
| `delivery` | `delivery \| pickup \| both` | `both` |
| `minSellerRating` | number 0–5 | `4.5` |
| `publishedWithinDays` | `1 \| 3 \| 7 \| 30` | `7` |
| `sort` | `relevance \| price_asc \| price_desc \| seller \| newest \| review_safety` | `review_safety` |
| `page` | integer ≥ 1 | `1` |

**Строгая валидация API.** В отличие от HTML-страниц (они санитизируют параметры через `parseSearchFilters`), `GET /api/search` возвращает `400 VALIDATION_ERROR` на невалидные `page`, `minPrice`, `maxPrice`, `sort`, `city`, `radiusKm`, `condition`, `category`, `delivery`, `minSellerRating`, `publishedWithinDays`, `q` длиннее 200 символов или `minPrice > maxPrice`. Неизвестные параметры игнорируются.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Невалидные параметры поиска.",
    "details": [{ "path": "page", "message": "page: минимум 1" }]
  }
}
```

Пример:

```bash
curl "http://localhost:3000/api/search?q=iPhone%2013&maxPrice=45000"
```

Ответ — `SearchResult`:

```json
{
  "query": { "q": "iPhone 13", "maxPrice": 45000, "sort": "relevance", "page": 1, "perPage": 12 },
  "parsed": {
    "raw": "iPhone 13",
    "keywords": ["iphone", "13"],
    "maxPrice": 45000,
    "notes": ["Учитываем цену до 45 000 ₽"]
  },
  "items": [
    {
      "listing": { "id": "lst-iphone13-clean", "title": "iPhone 13 128 ГБ, как новый", "price": 42500 },
      "seller": { "id": "seller-dmitry", "rating": 4.9 },
      "analysis": {
        "overallScore": 93,
        "level": "excellent",
        "label": "Отличный вариант",
        "breakdown": [],
        "warnings": [],
        "explanation": ["Подходит по характеристикам", "Цена ниже средней на 3%"]
      },
      "sellerAnalysis": { "trustScore": 93, "level": "high", "fraud": { "riskScore": 0, "level": "low" } }
    }
  ],
  "total": 5,
  "page": 1,
  "perPage": 12,
  "totalPages": 1,
  "summary": {
    "total": 5,
    "medianPrice": 41000,
    "minPrice": 27000,
    "maxPrice": 44900,
    "lowRiskShare": 60,
    "averageScore": 80
  },
  "facets": {
    "cities": [
      { "value": "Москва", "label": "Москва", "count": 3 },
      { "value": "Казань", "label": "Казань", "count": 1 },
      { "value": "Санкт-Петербург", "label": "Санкт-Петербург", "count": 1 }
    ],
    "categories": [{ "value": "smartphones", "label": "Смартфоны", "count": 5 }],
    "conditions": [
      { "value": "like_new", "label": "Как новое", "count": 2 },
      { "value": "good", "label": "Хорошее", "count": 2 },
      { "value": "used", "label": "Б/у", "count": 1 }
    ]
  },
  "demo": true,
  "tookMs": 18
}
```

`items[].analysis` — `ListingAnalysis`, `items[].sellerAnalysis` — `SellerAnalysis`. Полные типы — `src/lib/types.ts`.

`summary.lowRiskShare` — доля **уникальных продавцов** с низким риском накрутки среди выдачи (не доля объявлений).

---

## Объявления и продавцы

### `GET /api/listings/[id]?q=...`

Возвращает `ListingWithAnalysis` или `404`. Параметр `q` опционален:

- **с `q`** — relevance и `overallScore` считаются по тому же запросу, что и в выдаче, поэтому балл карточки совпадает с баллом в поиске;
- **без `q`** — прежнее поведение: relevance нейтральная (70), балл считается без поискового контекста.

```bash
curl "http://localhost:3000/api/listings/lst-iphone13-suspect?q=iPhone%2013%20%D0%B4%D0%BE%2045000"
```

```json
{
  "listing": { "id": "lst-iphone13-suspect", "price": 27000 },
  "seller": { "id": "seller-ivan", "rating": 4.6 },
  "analysis": {
    "overallScore": 57,
    "level": "fair",
    "relevance": { "score": 100, "titleMatch": true },
    "warnings": [
      { "code": "price_too_low", "severity": "high", "title": "Цена значительно ниже рынка", "description": "…" }
    ],
    "price": { "deltaPercent": -38.6, "level": "below", "benchmark": 44000, "sampleSize": 12 }
  },
  "sellerAnalysis": { "trustScore": 51, "level": "low", "fraud": { "riskScore": 34, "level": "medium" } }
}
```

> Без `q` этот же лот получит `overallScore: 48` (`risky`), потому что relevance будет нейтральной. UI должен передавать `?q=` из поисковой ссылки, чтобы баллы совпадали.

### `GET /api/sellers/[id]`

Возвращает `SellerProfile`:

```json
{
  "seller": { "id": "seller-oksana", "rating": 5, "reviewsCount": 63 },
  "analysis": {
    "trustScore": 48,
    "level": "low",
    "reviewDistribution": { "positive": 63, "neutral": 0, "negative": 0 },
    "reviewPercentages": { "positive": 100, "neutral": 0, "negative": 0 },
    "fraud": { "riskScore": 100, "level": "high", "label": "Высокий риск накрутки" }
  },
  "listings": [],
  "reviews": [],
  "demo": true
}
```

---

## Авторизация (email OTP)

Cookie сессии: `ar_session` (HttpOnly, SameSite=Lax, 30 дней, Secure в production).

### `POST /api/auth/request-code`

```bash
curl -X POST http://localhost:3000/api/auth/request-code \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com"}'
```

`200`:

```json
{
  "challengeId": "otp_9f5c…",
  "expiresAt": "2026-04-01T10:10:00.000Z",
  "demoCode": "123456"
}
```

`demoCode` присутствует только при `DEMO_MODE=true`. В production без email-адаптера — `503 EMAIL_DELIVERY_UNAVAILABLE`.

### `POST /api/auth/verify-code`

```bash
curl -X POST http://localhost:3000/api/auth/verify-code \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"challengeId":"otp_9f5c…","code":"123456"}'
```

`200`:

```json
{ "user": { "id": "usr_ab12…", "email": "demo@example.com" } }
```

Ошибки: `INVALID_CODE` (с `details.attemptsLeft`), `CODE_EXPIRED`, `INVALID_CHALLENGE`, `TOO_MANY_ATTEMPTS`.

### `POST /api/auth/logout`

Сбрасывает cookie. `200 { "ok": true }`.

### `GET /api/auth/me`

```bash
curl -b cookies.txt http://localhost:3000/api/auth/me
```

`200 { "user": { "id": "…", "email": "…" } }` или `{ "user": null }`.

---

## Сохранённые поиски (auth)

### `GET /api/saved-searches`

`200 { "savedSearches": SavedSearch[] }`.

### `POST /api/saved-searches`

```bash
curl -X POST http://localhost:3000/api/saved-searches \
  -b cookies.txt -H "Content-Type: application/json" \
  -d '{"queryString":"q=iPhone+13&maxPrice=45000","title":"iPhone 13 до 45 000","notify":true}'
```

`201 { "savedSearch": SavedSearch }`. Лимит 20 → `409 SAVED_SEARCH_LIMIT`.

`queryString` нормализуется через `parseSearchFilters`; заголовок строится из q + города/категории/цены, если не передан.

> В demo `SavedSearch.newMatchesCount` — это **число совпадений на последней проверке** (`refresh`), а не количество непрочитанных новых объявлений. Уведомления о проверках хранятся отдельно и дедуплицируются; приветственное system-уведомление создаётся один раз за жизнь пользователя.

### `PATCH /api/saved-searches/[id]`

```json
{ "notify": false }
```

`200 { "savedSearch": SavedSearch }`, иначе `404`.

### `DELETE /api/saved-searches/[id]`

`200 { "deleted": true }`, иначе `404`.

---

## Уведомления (auth)

### `GET /api/notifications`

```json
{
  "notifications": [
    {
      "id": "ntf_…",
      "userId": "usr_…",
      "kind": "system",
      "title": "Добро пожаловать в Авито Радар",
      "body": "Сохраняйте поиски…",
      "href": "/saved",
      "readAt": null,
      "createdAt": "2026-04-01T10:00:00.000Z"
    }
  ],
  "unread": 1
}
```

### `POST /api/notifications/read`

```json
{ "ids": ["ntf_1", "ntf_2"] }
```

Без `ids` — отметить все. `200 { "ok": true }`.

---

## Служебные

### `GET /api/health`

```json
{
  "status": "ok",
  "mode": "demo",
  "demo": true,
  "version": "1.0.0",
  "uptimeSeconds": 42,
  "timestamp": "2026-04-01T10:00:00.000Z",
  "checks": {
    "dbConfigured": true,
    "emailConfigured": false,
    "cronConfigured": true
  }
}
```

Не падает в demo, даже если PostgreSQL не запущен.

### `GET|POST /api/cron/refresh`

Запускает обход notify-поисков. Защита:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  "http://localhost:3000/api/cron/refresh"
```

Также поддерживаются `x-cron-secret` и `?secret=`. Без `CRON_SECRET` — `503 CRON_NOT_CONFIGURED`, с неверным — `401`. `?force=1` игнорирует throttle 30 минут.

Refresh обновляет `lastCheckedAt` и `newMatchesCount` (число совпадений на проверке). Повторный запуск в течение 24 часов не создаёт второе уведомление по тому же поиску (dedupe по href). В demo тело уведомления честно сообщает, что новых объявлений в каталоге нет.

Ответ:

```json
{ "checked": 2, "notificationsCreated": 1, "skipped": 0, "demo": true }
```

В `vercel.json` cron вызывается каждые 30 минут; Vercel добавляет `Authorization: Bearer $CRON_SECRET`, если переменная задана в проекте.
