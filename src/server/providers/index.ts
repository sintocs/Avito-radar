import type { ListingProvider } from "./types";
import { DemoProvider } from "./demo";
import { AvitoProvider } from "./avito/provider";

/**
 * Выбор провайдера объявлений.
 * По умолчанию — demo. Avito включается явно через USE_AVITO_PROVIDER=true.
 */
export function getListingProvider(): ListingProvider {
  if ((process.env.USE_AVITO_PROVIDER ?? "false").toLowerCase() === "true") {
    return new AvitoProvider();
  }
  return new DemoProvider();
}

export { DemoProvider, AvitoProvider };
export * from "./types";
