import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runRefresh } from "../src/server/jobs/refresh";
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

describe("refresh и saved searches: demo-семантика", () => {
  it("newMatchesCount = число совпадений, повторный refresh не дублирует уведомление", async () => {
    const user = await demoStore.findOrCreateUser(uniqueEmail("refresh"));
    const saved = await createSavedSearch(user.id, {
      queryString: "q=iPhone+13&maxPrice=45000",
      notify: true,
    });
    expect(saved.newMatchesCount).toBe(0);

    const first = await runRefresh({ force: true });
    expect(first.checked).toBe(1);
    expect(first.notificationsCreated).toBe(1);

    const refreshed = (await getSavedSearches(user.id)).find((item) => item.id === saved.id);
    expect(refreshed?.newMatchesCount).toBe(5);

    const firstNotifications = (await getNotifications(user.id)).filter(
      (notification) => notification.kind === "new_matches",
    );
    expect(firstNotifications).toHaveLength(1);
    expect(firstNotifications[0].body).toContain("Демо-проверка");
    expect(firstNotifications[0].body).toContain("новых объявлений в демо-каталоге нет");

    const second = await runRefresh({ force: true });
    expect(second.notificationsCreated).toBe(0);
    const secondNotifications = (await getNotifications(user.id)).filter(
      (notification) => notification.kind === "new_matches",
    );
    expect(secondNotifications).toHaveLength(1);

    const afterSecond = (await getSavedSearches(user.id)).find((item) => item.id === saved.id);
    expect(afterSecond?.newMatchesCount).toBe(5);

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
