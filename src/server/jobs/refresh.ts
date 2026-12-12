import { searchHref } from "../../lib/search-params";
import type { SavedSearch } from "../../lib/types";
import { isDemoMode } from "../config";
import { getStore, type StoreContract } from "../repositories";
import {
  collectMatchingListings,
  type CatalogOptions,
  type CollectedMatchingListings,
} from "../services/catalog";

const THROTTLE_MS = 30 * 60 * 1000;
const NOTIFICATION_DEDUPE_MS = 60 * 1000;
const MAX_SEEN_IDS = 1_000;

export interface RefreshResult {
  checked: number;
  notificationsCreated: number;
  newMatches: number;
  skipped: number;
  demo: boolean;
}

export interface RefreshOptions {
  force?: boolean;
  now?: Date;
  store?: StoreContract;
  collectListings?: (
    filters: SavedSearch["filters"],
    options?: CatalogOptions,
  ) => Promise<CollectedMatchingListings>;
}

function hrefFor(search: SavedSearch): string {
  const base = searchHref(search.filters);
  return `${base}${base.includes("?") ? "&" : "?"}savedSearch=${search.id}`;
}

function listingRef(externalId: string | undefined, id: string): string {
  return externalId ?? id;
}

/**
 * Обход notify-поисков с реальной семантикой новых объявлений:
 * baseline при пустом seenListingIds, затем diff по externalId ?? id.
 */
export async function runRefresh(options: RefreshOptions = {}): Promise<RefreshResult> {
  const now = options.now ?? new Date();
  const demo = isDemoMode();
  const store = options.store ?? getStore();
  const collect = options.collectListings ?? collectMatchingListings;
  const searches = await store.listNotifySavedSearches();

  let checked = 0;
  let notificationsCreated = 0;
  let newMatches = 0;
  let skipped = 0;

  for (const search of searches) {
    const lastCheckedMs = new Date(search.lastCheckedAt).getTime();
    if (!options.force && Number.isFinite(lastCheckedMs) && now.getTime() - lastCheckedMs < THROTTLE_MS) {
      skipped += 1;
      continue;
    }

    checked += 1;
    const collected = await collect(search.filters, {
      bypassProviderCache: true,
      now,
    });
    const currentIds = collected.items.map((item) =>
      listingRef(item.listing.externalId, item.listing.id),
    );
    const seen = Array.isArray(search.seenListingIds) ? search.seenListingIds : [];

    let newIds: string[];
    if (seen.length === 0) {
      // Поиск мог быть создан без совпадений: baseline пуст, но объявление,
      // опубликованное после создания/последней проверки, уже является новым.
      const lastCheckedMs = new Date(search.lastCheckedAt).getTime();
      const publishedAfterBaseline = collected.items
        .filter((item) => {
          if (!Number.isFinite(lastCheckedMs)) return false;
          const publishedMs = new Date(item.listing.publishedAt).getTime();
          return Number.isFinite(publishedMs) && publishedMs > lastCheckedMs;
        })
        .map((item) => listingRef(item.listing.externalId, item.listing.id));

      if (publishedAfterBaseline.length === 0) {
        await store.updateSavedSearch(search.userId, search.id, {
          lastCheckedAt: now.toISOString(),
          newMatchesCount: 0,
          seenListingIds: [...new Set(currentIds)].slice(0, MAX_SEEN_IDS),
        });
        continue;
      }
      newIds = [...new Set(publishedAfterBaseline)];
    } else {
      const seenSet = new Set(seen);
      newIds = [...new Set(currentIds.filter((id) => !seenSet.has(id)))];
    }
    newMatches += newIds.length;

    if (newIds.length > 0) {
      const href = hrefFor(search);
      const dedupeSince = new Date(now.getTime() - NOTIFICATION_DEDUPE_MS).toISOString();
      const alreadyNotified = await store.hasNotificationSince(search.userId, href, dedupeSince);
      if (!alreadyNotified) {
        const newIdSet = new Set(newIds);
        const firstNew =
          collected.items.find((item) =>
            newIdSet.has(listingRef(item.listing.externalId, item.listing.id)),
          ) ?? collected.items[0];
        const firstTitle = firstNew?.listing.title;

        await store.createNotification({
          userId: search.userId,
          kind: "new_matches",
          title: "Новые объявления по сохранённому поиску",
          body: `Новых объявлений по запросу «${search.title}»: ${newIds.length}.${
            firstTitle ? ` Первое: «${firstTitle}».` : ""
          }`,
          href,
          imageUrl: firstNew?.listing.images[0],
        });
        notificationsCreated += 1;
      }

      const mergedSeen = [...new Set([...seen, ...currentIds])].slice(-MAX_SEEN_IDS);
      await store.updateSavedSearch(search.userId, search.id, {
        lastCheckedAt: now.toISOString(),
        newMatchesCount: newIds.length,
        seenListingIds: mergedSeen,
      });
    } else {
      await store.updateSavedSearch(search.userId, search.id, {
        lastCheckedAt: now.toISOString(),
        newMatchesCount: 0,
      });
    }
  }

  return { checked, notificationsCreated, newMatches, skipped, demo };
}
