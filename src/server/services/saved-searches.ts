import { CATEGORIES, CONDITIONS } from "../../lib/constants";
import { buildSearchQueryString, parseSearchFilters } from "../../lib/search-params";
import type { AppNotification, SavedSearch, SearchFilters } from "../../lib/types";
import { formatPrice } from "../../lib/utils";
import { getStore } from "../repositories";
import { collectMatchingListings } from "./catalog";

export const SAVED_SEARCH_LIMIT = 20;
export const WELCOME_NOTIFICATION_TITLE = "Добро пожаловать в Авито Радар";
const MAX_BASELINE_IDS = 1_000;

export class SavedSearchLimitError extends Error {
  readonly code = "SAVED_SEARCH_LIMIT";

  constructor() {
    super(`Можно сохранить не более ${SAVED_SEARCH_LIMIT} поисков.`);
    this.name = "SavedSearchLimitError";
  }
}

export class SavedSearchValidationError extends Error {
  readonly code = "SAVED_SEARCH_INVALID";

  constructor(message: string) {
    super(message);
    this.name = "SavedSearchValidationError";
  }
}

function hasMeaningfulFilters(filters: SearchFilters): boolean {
  return Boolean(
    filters.q ||
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined ||
      filters.city ||
      filters.category ||
      filters.condition ||
      filters.delivery ||
      filters.minSellerRating !== undefined ||
      filters.publishedWithinDays !== undefined,
  );
}

function parseQueryString(queryString: string): SearchFilters {
  const raw = queryString.trim();
  const withoutPath = raw.includes("?") ? raw.slice(raw.indexOf("?") + 1) : raw.replace(/^\?/, "");
  const params = new URLSearchParams(withoutPath);
  return parseSearchFilters(params);
}

export function buildSavedSearchTitle(filters: SearchFilters): string {
  const parts: string[] = [];
  if (filters.q.trim()) parts.push(filters.q.trim());
  if (filters.city) parts.push(filters.city);
  if (filters.category) parts.push(CATEGORIES[filters.category].label);
  if (filters.condition) parts.push(CONDITIONS[filters.condition].short);
  if (filters.maxPrice !== undefined && filters.maxPrice > 0) parts.push(`до ${formatPrice(filters.maxPrice)}`);

  const title = parts.join(" • ");
  return (title || "Сохранённый поиск").slice(0, 120);
}

export async function getSavedSearches(userId: string): Promise<SavedSearch[]> {
  return getStore().getSavedSearches(userId);
}

export async function createSavedSearch(
  userId: string,
  input: { queryString: string; title?: string; notify?: boolean },
): Promise<SavedSearch> {
  const filters = parseQueryString(input.queryString ?? "");
  if (!hasMeaningfulFilters(filters)) {
    throw new SavedSearchValidationError("Добавьте поисковый запрос или хотя бы один фильтр.");
  }

  const store = getStore();
  const existingCount = await store.countSavedSearches(userId);
  if (existingCount >= SAVED_SEARCH_LIMIT) throw new SavedSearchLimitError();

  const queryString = buildSearchQueryString(filters);
  const title = (input.title?.trim() || buildSavedSearchTitle(filters)).slice(0, 120);

  let baselineIds: string[] = [];
  try {
    const baseline = await collectMatchingListings(filters);
    baselineIds = [
      ...new Set(baseline.items.map((item) => item.listing.externalId ?? item.listing.id)),
    ].slice(0, MAX_BASELINE_IDS);
  } catch {
    // demo/legacy: baseline можно оставить пустым, первый refresh его заполнит без уведомления
    baselineIds = [];
  }

  const search = await store.createSavedSearch({
    userId,
    title,
    filters,
    queryString,
    notify: input.notify ?? true,
    seenListingIds: baselineIds,
  });

  if (existingCount === 0) {
    const shouldSendWelcome = await store.claimWelcomeNotification(userId, WELCOME_NOTIFICATION_TITLE);
    if (shouldSendWelcome) {
      await store.createNotification({
        userId,
        kind: "system",
        title: WELCOME_NOTIFICATION_TITLE,
        body: "Сохраняйте поиски — мы проверим новые совпадения и пришлём уведомление. Оценки носят рекомендательный характер.",
        href: "/saved",
      });
    }
  }

  return search;
}

export async function updateSavedSearch(
  userId: string,
  id: string,
  patch: { notify?: boolean },
): Promise<SavedSearch | null> {
  const payload: { notify?: boolean } = {};
  if (patch.notify !== undefined) payload.notify = Boolean(patch.notify);
  if (Object.keys(payload).length === 0) return (await getStore().getSavedSearches(userId)).find((item) => item.id === id) ?? null;
  return getStore().updateSavedSearch(userId, id, payload);
}

export async function deleteSavedSearch(userId: string, id: string): Promise<boolean> {
  return getStore().deleteSavedSearch(userId, id);
}

export async function getNotifications(userId: string): Promise<AppNotification[]> {
  return getStore().listNotifications(userId);
}

export async function markNotificationsRead(userId: string, ids?: string[]): Promise<void> {
  await getStore().markNotificationsRead(userId, ids);
}
