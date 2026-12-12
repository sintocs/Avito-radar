import { CATEGORIES, CONDITIONS } from "../../lib/constants";
import { buildSearchQueryString, parseSearchFilters } from "../../lib/search-params";
import type { AppNotification, SavedSearch, SearchFilters } from "../../lib/types";
import { formatPrice } from "../../lib/utils";
import { demoStore } from "../repositories/demo-store";

export const SAVED_SEARCH_LIMIT = 20;
export const WELCOME_NOTIFICATION_TITLE = "Добро пожаловать в Авито Радар";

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
  return demoStore.getSavedSearches(userId);
}

export async function createSavedSearch(
  userId: string,
  input: { queryString: string; title?: string; notify?: boolean },
): Promise<SavedSearch> {
  const filters = parseQueryString(input.queryString ?? "");
  if (!hasMeaningfulFilters(filters)) {
    throw new SavedSearchValidationError("Добавьте поисковый запрос или хотя бы один фильтр.");
  }

  const existingCount = await demoStore.countSavedSearches(userId);
  if (existingCount >= SAVED_SEARCH_LIMIT) throw new SavedSearchLimitError();

  const queryString = buildSearchQueryString(filters);
  const title = (input.title?.trim() || buildSavedSearchTitle(filters)).slice(0, 120);

  const search = await demoStore.createSavedSearch({
    userId,
    title,
    filters,
    queryString,
    notify: input.notify ?? true,
  });

  if (existingCount === 0) {
    const shouldSendWelcome = await demoStore.claimWelcomeNotification(userId, WELCOME_NOTIFICATION_TITLE);
    if (shouldSendWelcome) {
      await demoStore.createNotification({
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
  if (Object.keys(payload).length === 0) return (await demoStore.getSavedSearches(userId)).find((item) => item.id === id) ?? null;
  return demoStore.updateSavedSearch(userId, id, payload);
}

export async function deleteSavedSearch(userId: string, id: string): Promise<boolean> {
  return demoStore.deleteSavedSearch(userId, id);
}

export async function getNotifications(userId: string): Promise<AppNotification[]> {
  return demoStore.listNotifications(userId);
}

export async function markNotificationsRead(userId: string, ids?: string[]): Promise<void> {
  await demoStore.markNotificationsRead(userId, ids);
}
