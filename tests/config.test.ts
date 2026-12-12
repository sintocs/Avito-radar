import { afterEach, describe, expect, it, vi } from "vitest";
import { getAuthSecret, getCronSecret } from "../src/server/config";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("production secrets", () => {
  it("не принимает placeholder AUTH_SECRET в production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("AUTH_SECRET", "replace-with-random-32-plus-chars");

    expect(() => getAuthSecret()).toThrow(/AUTH_SECRET/);
  });

  it("отключает cron при placeholder CRON_SECRET", () => {
    vi.stubEnv("CRON_SECRET", "replace-with-random-cron-secret");
    expect(getCronSecret()).toBeNull();
  });

  it("принимает случайные секреты достаточной длины", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("AUTH_SECRET", "a".repeat(48));
    vi.stubEnv("CRON_SECRET", "c".repeat(40));

    expect(getAuthSecret()).toBe("a".repeat(48));
    expect(getCronSecret()).toBe("c".repeat(40));
  });
});
