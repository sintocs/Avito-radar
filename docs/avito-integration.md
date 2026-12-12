# Интеграция с официальным API Avito

## Правовая и техническая рамка

Проект использует **только официальные способы доступа к данным Avito**:

- OAuth2 `client_credentials`;
- настраиваемый base URL и путь поиска из партнёрской документации;
- никакого scraping HTML, обхода CAPTCHA, прокси, эмуляции браузера, автоподбора cookies.

Публичного поискового API у Avito нет. Доступ к поиску и отзывам оформляется отдельным партнёрским соглашением; набор endpoint'ов, лимиты и поля ответа зависят от тарифа. Поэтому адаптер не «угадывает» конкретный контракт, а даёт настраиваемую точку подключения и явные ошибки.

## Конфигурация

```env
USE_AVITO_PROVIDER=true

AVITO_API_BASE_URL="https://api.avito.ru"
AVITO_SEARCH_PATH="/search"
AVITO_OAUTH_PATH="/token"

AVITO_CLIENT_ID="..."
AVITO_CLIENT_SECRET="..."
```

| Переменная | Обязательна | Назначение |
| --- | --- | --- |
| `AVITO_API_BASE_URL` | да | Base URL официального API |
| `AVITO_CLIENT_ID` | да | OAuth2 client id |
| `AVITO_CLIENT_SECRET` | да | OAuth2 client secret |
| `AVITO_SEARCH_PATH` | нет | Путь поиска (по умолчанию `/search`) |
| `AVITO_OAUTH_PATH` | нет | Путь token endpoint (по умолчанию `/token`) |

Секреты не коммитятся. В `.env.example` — только плейсхолдеры.

## Статус в MVP

`AvitoProvider` реализован и покрывает транспорт, OAuth, таймауты, обработку 401/429/5xx и маппинг в `Listing`. При этом:

- в `DEMO_MODE` / `DATA_MODE=demo` провайдер **не вызывается**;
- при `USE_AVITO_PROVIDER=true` каталог реально использует `CachedListingProvider(AvitoProvider)`;
- поиск ограничен `PROVIDER_MAX_PAGES` (default 3), страницы кэшируются `PROVIDER_CACHE_TTL_SECONDS`;
- `marketPrice` для лотов без цены считается медианой похожих и кэшируется `MARKET_CACHE_TTL_SECONDS`;
- registry последних объявлений/продавцов/отзывов (10 минут, 500 лотов) обеспечивает карточки и профили;
- без партнёрских endpoint'ов `searchListings` вернёт `ProviderNotConfiguredError` → API 503; demo не подменяется.

## OAuth2

`src/server/providers/avito/provider.ts`:

1. `POST {baseUrl}{oauthPath}` с `application/x-www-form-urlencoded`:
   `grant_type=client_credentials`, `client_id`, `client_secret`.
2. Читает `access_token` и `expires_in` (по умолчанию 3600 с).
3. Кэширует токен в памяти до истечения (с запасом 30 с).
4. На `401` сбрасывает кэш и повторяет запрос один раз.
5. Таймаут — 10 секунд (`AbortSignal.timeout`).

Ответ без `access_token` → `ProviderRequestError` (502), без утечки тела ответа в клиент.

## Поиск

`searchListings(filters)` собирает GET-запрос:

| Параметр фильтра | Query-параметр |
| --- | --- |
| `q` | `q` |
| `minPrice` | `price_min` |
| `maxPrice` | `price_max` |
| `city` | `city` |
| `category` | `category` |
| `condition` | `condition` |
| `delivery` | `delivery` |
| `radiusKm` | `radius_km` |
| `minSellerRating` | `seller_rating_min` |
| `publishedWithinDays` | `published_within_days` |
| `page` | `page` |
| `sort` | `sort` |

> `delivery`, `radius_km`, `seller_rating_min`, `published_within_days` — предположения адаптера; перед production их нужно сверить с партнёрской документацией. Неподтверждённые параметры не выдумываются.

Маппинг ответа терпим к разным обёрткам: `items`, `listings`, `results`, вложенный `data`. `id` и `externalId` берутся из raw id; если его нет — используется детерминированный hash от `url|title|publishedAt|price`. Каждый элемент приводится к `Listing` через defensive-функции (`readString`, `readNumber`, `extractImages`, `extractCharacteristics`). Незнакомые поля игнорируются, отсутствующие получают безопасные значения.

Маппинг справочников:

- condition: `new` / `like_new` / `good` / `used` / `for_parts`, плюс русские варианты;
- category: по ключевым словам заголовка/категории (iPhone/Samsung → smartphones, MacBook → laptops, PlayStation/Switch → gaming и т. д.);
- delivery: `delivery` / `pickup` / `both`;
- изображения: строки или объекты `{url|src|image_url}`;
- характеристики: массив `{label|name, value|text}` или объект.

## Ошибки

| Ситуация | Исключение | API |
| --- | --- | --- |
| Не заданы base URL / client id / secret | `ProviderNotConfiguredError` | `503 PROVIDER_NOT_CONFIGURED` |
| Token endpoint вернул не-2xx | `ProviderRequestError(status)` | `502` / `429` |
| 401 при поиске | сброс токена + 1 повтор | — |
| 429 | `ProviderRequestError(429, retryAfterSeconds)` | `429` + `Retry-After` |
| 5xx | `ProviderRequestError(status)` | `502` |
| Таймаут/сеть | ошибка fetch | `502`/`500` через обработчик |

Тексты ошибок понятные, без секретов и внутренних URL с токенами.

## Профиль и отзывы

`getSeller` и `getSellerReviews` в адаптере намеренно возвращают `ProviderNotConfiguredError` с пояснением: endpoint'ы профиля/отзывов зависят от партнёрского тарифа и должны быть добавлены после согласования. Это честнее, чем возвращать пустые данные или пытаться парсить публичные страницы.

## Ограничения и следующие шаги

1. После получения партнёрской документации — зафиксировать точные пути и схемы ответа, добавить contract-тесты на моках.
2. Подключить реальные партнёрские endpoint'ы и сверить имена query-параметров (`delivery`, `radius_km`, `seller_rating_min`, `published_within_days` — предположения адаптера, требуют подтверждения).
3. Реализовать endpoint'ы продавца/отзывов, если они доступны по договору.
4. Добавить ретраи с экспоненциальной задержкой для 5xx/сетевых ошибок и circuit breaker.
5. Синхронизировать `PriceBenchmark` фоновой задачей, обновлять `marketPrice`.
6. Мониторить 429 и соблюдать лимиты партнёрского API.

## Запрещено

- Парсить HTML-страницы Avito.
- Обходить CAPTCHA, антибот-защиту, rate limit.
- Использовать неофициальные мобильные API и реверс-инжиниринг.
- Хранить чужие cookies/токены пользователей Avito.

При отсутствии официального доступа сервис остаётся в demo-режиме на собственных фикстурах.
