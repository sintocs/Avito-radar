import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runRefresh } from "../src/server/jobs/refresh";
import { collectMatchingListings } from "../src/server/services/catalog";
import { demoStore } from "../src/server/repositories/demo-store";
import {
  WELCOME_NOTIFICATION_TITLE,
  createSavedSearch,
  deleteSavedSearch,
  getNotifications,
  getSavedSearches,
} from "../src/server/services/saved-searches";

let stateDir = "";

beforeAll(async () => {
  stateDir = await mkdtemp(path.join(tmpdir(), "avito-radar-refresh-"));
  process.env.DEMO_STATE_PATH = path.join(stateDir, "demo-state.json");
});

afterAll(async () => {
  if (stateDir) await rm(stateDir, { recursive: true, force: true });
});

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
}

describe("refresh и saved searches: реальные новые совпадения", () => {
  it("baseline без уведомления, затем только новые externalId/id, повторный refresh без дублей", async () => {
    const user = await demoStore.findOrCreateUser(uniqueEmail("refresh"));
    const saved = await createSavedSearch(user.id, {
      queryString: "q=iPhone+13&maxPrice=45000",
      notify: true,
    });
    expect(saved.newMatchesCount).toBe(0);
    expect(saved.seenListingIds).toHaveLength(5);
    const baseline = saved.seenListingIds ?? [];

    const first = await runRefresh({ force: true });
    expect(first.checked).toBe(1);
    expect(first.notificationsCreated).toBe(0);
    expect(first.newMatches).toBe(0);

    const afterFirst = (await getSavedSearches(user.id)).find((item) => item.id === saved.id);
    expect(afterFirst?.newMatchesCount).toBe(0);
    expect(
      (await getNotifications(user.id)).filter((notification) => notification.kind === "new_matches"),
    ).toHaveLength(0);

    // Имитация появления одного нового объявления: удаляем его из seen.
    await demoStore.updateSavedSearch(user.id, saved.id, {
      seenListingIds: baseline.slice(1),
    });

    const second = await runRefresh({ force: true });
    expect(second.notificationsCreated).toBe(1);
    expect(second.newMatches).toBe(1);

    const afterSecond = (await getSavedSearches(user.id)).find((item) => item.id === saved.id);
    expect(afterSecond?.newMatchesCount).toBe(1);
    expect(afterSecond?.seenListingIds).toHaveLength(5);

    const notifications = (await getNotifications(user.id)).filter(
      (notification) => notification.kind === "new_matches",
    );
    expect(notifications).toHaveLength(1);
    expect(notifications[0].title).toBe("Новые объявления по сохранённому поиску");
    expect(notifications[0].body).toContain("Новых объявлений");
    expect(notifications[0].body).toContain("1");

    const third = await runRefresh({ force: true });
    expect(third.notificationsCreated).toBe(0);
    expect(third.newMatches).toBe(0);
    expect(
      (await getNotifications(user.id)).filter((notification) => notification.kind === "new_matches"),
    ).toHaveLength(1);

    const afterThird = (await getSavedSearches(user.id)).find((item) => item.id === saved.id);
    expect(afterThird?.newMatchesCount).toBe(0);

    await deleteSavedSearch(user.id, saved.id);
  });

  it("использует externalId для поиска новых объявлений", async () => {
    const user = await demoStore.findOrCreateUser(uniqueEmail("external"));
    const saved = await createSavedSearch(user.id, {
      queryString: "q=iPhone+13&maxPrice=45000",
      notify: true,
    });
    const base = await collectMatchingListings({ q: "iPhone 13", maxPrice: 45_000 });
    const first = base.items[0];
    const newItem = {
      ...first,
      listing: {
        ...first.listing,
        id: "provider-new-id",
        externalId: "provider-external-new",
        title: "iPhone 13, новое объявление",
      },
    };
    const fakeCollect = async () => ({ ...base, items: [newItem, ...base.items] });

    const refresh = await runRefresh({ force: true, collectListings: fakeCollect });
    expect(refresh.newMatches).toBe(1);
    expect(refresh.notificationsCreated).toBe(1);

    const updated = (await getSavedSearches(user.id)).find((item) => item.id === saved.id);
    expect(updated?.newMatchesCount).toBe(1);
    expect(updated?.seenListingIds).toContain("provider-external-new");

    const repeat = await runRefresh({ force: true, collectListings: fakeCollect });
    expect(repeat.newMatches).toBe(0);
    expect(repeat.notificationsCreated).toBe(0);

    await deleteSavedSearch(user.id, saved.id);
  });

  it("первый refresh после поиска без совпадений ловит объявление, опубликованное после baseline", async () => {
    const user = await demoStore.findOrCreateUser(uniqueEmail("empty-baseline"));
    const saved = await createSavedSearch(user.id, {
      queryString: "q=Nokia+3310",
      notify: true,
    });
    expect(saved.seenListingIds ?? []).toHaveLength(0);

    const base = await collectMatchingListings({ q: "iPhone 13" });
    const source = base.items[0];
    if (!source) throw new Error("Нет демо-объявления для теста");
    const publishedAt = new Date(Date.now() + 1_000).toISOString();
    const freshItem = {
      ...source,
      listing: {
        ...source.listing,
        id: "provider-new-empty-baseline",
        externalId: "provider-new-empty-baseline",
        publishedAt,
      },
    };
    const fakeCollect = async () => ({ ...base, items: [freshItem] });

    const result = await runRefresh({
      force: true,
      now: new Date(Date.now() + 2_000),
      collectListings: fakeCollect,
    });
    expect(result.newMatches).toBe(1);
    expect(result.notificationsCreated).toBe(1);

    const updated = (await getSavedSearches(user.id)).find((item) => item.id === saved.id);
    expect(updated?.newMatchesCount).toBe(1);
    expect(updated?.seenListingIds).toContain("provider-new-empty-baseline");

    const notifications = (await getNotifications(user.id)).filter(
      (notification) => notification.kind === "new_matches",
    );
    expect(notifications).toHaveLength(1);

    await deleteSavedSearch(user.id, saved.id);
  });

  it("уважает throttle без force", async () => {
    const user = await demoStore.findOrCreateUser(uniqueEmail("throttle"));
    const saved = await createSavedSearch(user.id, {
      queryString: "q=iPhone+13&maxPrice=45000",
      notify: true,
    });

    const result = await runRefresh();
    expect(result.checked).toBe(0);
    expect(result.skipped).toBe(1);
    expect(result.notificationsCreated).toBe(0);

    await deleteSavedSearch(user.id, saved.id);
  });

  it("welcome-уведомление не дублируется после удаления всех поисков", async () => {
    const user = await demoStore.findOrCreateUser(uniqueEmail("welcome"));
    await createSavedSearch(user.id, { queryString: "q=MacBook+Air", notify: false });

    let notifications = await getNotifications(user.id);
    expect(notifications.filter((item) => item.title === WELCOME_NOTIFICATION_TITLE)).toHaveLength(1);

    for (const search of await getSavedSearches(user.id)) {
      await deleteSavedSearch(user.id, search.id);
    }
    expect(await getSavedSearches(user.id)).toHaveLength(0);

    const second = await createSavedSearch(user.id, { queryString: "q=PlayStation+5", notify: false });
    notifications = await getNotifications(user.id);
    expect(notifications.filter((item) => item.title === WELCOME_NOTIFICATION_TITLE)).toHaveLength(1);

    await deleteSavedSearch(user.id, second.id);
  });
});
