import { searchHref } from "../../lib/search-params";
import type { SavedSearch } from "../../lib/types";
import { isDemoMode } from "../config";
import { demoStore } from "../repositories/demo-store";
import { searchListings } from "../services/catalog";

const THROTTLE_MS = 30 * 60 * 1000;
const NOTIFICATION_DEDUPE_MS = 24 * 60 * 60 * 1000;

export interface RefreshResult {
  checked: number;
  notificationsCreated: number;
  skipped: number;
  demo: boolean;
}

function hrefFor(search: SavedSearch): string {
  const base = searchHref(search.filters);
  return `${base}${base.includes("?") ? "&" : "?"}savedSearch=${search.id}`;
}

/**
 * Обход сохранённых поисков с notify=true.
 * В демо-режиме новых объявлений физически не появляется, поэтому уведомление
 * честно помечается как демо-проверка. Повторы ограничены throttle и суточным dedupe.
 */
export async function runRefresh(options: { force?: boolean; now?: Date } = {}): Promise<RefreshResult> {
  const now = options.now ?? new Date();
  const demo = isDemoMode();
  const searches = await demoStore.listNotifySavedSearches();

  let checked = 0;
  let notificationsCreated = 0;
  let skipped = 0;

  for (const search of searches) {
    const lastCheckedMs = new Date(search.lastCheckedAt).getTime();
    if (!options.force && Number.isFinite(lastCheckedMs) && now.getTime() - lastCheckedMs < THROTTLE_MS) {
      skipped += 1;
      continue;
    }

    checked += 1;
    const result = await searchListings(search.filters);
    const href = hrefFor(search);
    const dedupeSince = new Date(now.getTime() - NOTIFICATION_DEDUPE_MS).toISOString();
    const alreadyNotified = await demoStore.hasNotificationSince(search.userId, href, dedupeSince);

    if (result.total > 0 && !alreadyNotified) {
      await demoStore.createNotification({
        userId: search.userId,
        kind: "new_matches",
        title: "Обновление по сохранённому поиску",
        body: demo
          ? `Демо-проверка: ${result.total} объявлений соответствуют запросу «${search.title}»; новых объявлений в демо-каталоге нет.`
          : `${result.total} объявлений соответствуют запросу «${search.title}».`,
        href,
        imageUrl: result.items[0]?.listing.images[0],
      });
      notificationsCreated += 1;
    }

    await demoStore.updateSavedSearch(search.userId, search.id, {
      lastCheckedAt: now.toISOString(),
      // Контрактное поле: в demo храним число совпадений на последней проверке,
      // а не «непрочитанные новые». См. README/docs/api.md.
      newMatchesCount: result.total,
    });
  }

  return { checked, notificationsCreated, skipped, demo };
}
