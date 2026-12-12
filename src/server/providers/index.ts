import type { ListingProvider } from "./types";
import { DemoProvider } from "./demo";
import { AvitoProvider } from "./avito/provider";
import { CachedListingProvider } from "./cached";
import { isAvitoProviderEnabled } from "../config";

let cachedAvitoProvider: ListingProvider | null = null;

/**
 * Выбор провайдера объявлений.
 * По умолчанию — demo. Avito включается явно через USE_AVITO_PROVIDER=true
 * и оборачивается в CachedListingProvider.
 *
 * Singleton важен для OAuth: AvitoProvider кэширует access token в инстансе,
 * иначе каждый поиск/страница профиля заново ходили бы за токеном.
 */
export function getListingProvider(): ListingProvider {
  if (isAvitoProviderEnabled()) {
    cachedAvitoProvider ??= new CachedListingProvider(new AvitoProvider());
    return cachedAvitoProvider;
  }
  return new DemoProvider();
}

/** Сброс singleton в тестах/при смене конфигурации провайдера. */
export function resetListingProviderForTests(): void {
  cachedAvitoProvider = null;
}

export { DemoProvider, AvitoProvider, CachedListingProvider };
export * from "./types";
