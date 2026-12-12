import { beforeEach, describe, expect, it } from "vitest";
import { GET } from "../src/app/api/search/route";
import { setRedisClientForTests } from "../src/server/redis/client";

beforeEach(() => {
  setRedisClientForTests(null);
});

describe("GET /api/search: route-level контракт", () => {
  it("возвращает 400 на невалидные параметры", async () => {
    const response = await GET(new Request("http://localhost/api/search?page=0&sort=bad"));
    expect(response.status).toBe(400);
    const body = (await response.json()) as { error: { code: string; details: Array<{ path: string }> } };
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details.map((issue) => issue.path)).toEqual(expect.arrayContaining(["page", "sort"]));
  });

  it("возвращает 200, X-RateLimit-* и результаты", async () => {
    const response = await GET(new Request("http://localhost/api/search?q=iPhone%2013&maxPrice=45000"));
    expect(response.status).toBe(200);
    expect(response.headers.get("x-ratelimit-limit")).toBe("60");
    expect(response.headers.get("x-ratelimit-remaining")).not.toBeNull();
    const body = (await response.json()) as { total: number };
    expect(body.total).toBe(5);
  });
});
