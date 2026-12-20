// @vitest-environment node
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { problem } from "../../../../tests/mocks/problem";
import { server } from "../../../../tests/mocks/server";

const page = { items: [], page: 0, size: 12, totalItems: 0 };

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("DRISSMAN_API_URL", "http://backend.local");
});

describe("findSites", () => {
  it("retombe sur la ville et le quartier quand la carte est indisponible", async () => {
    const seen: string[] = [];
    server.use(
      http.get("http://backend.local/api/v1/public/sites", ({ request }) => {
        const { search, searchParams } = new URL(request.url);
        seen.push(search);
        return searchParams.has("latitude") ? problem(502, { code: "MAP_SERVICE_UNAVAILABLE" }) : HttpResponse.json(page);
      })
    );
    const { findSites } = await import("./queries");
    const result = await findSites({ city: "Douala", latitude: 4, longitude: 9, radiusMeters: 5000 });
    expect(result.mapUnavailable).toBe(true);
    expect(seen[1]).toBe("?city=Douala");
  });

  it("laisse passer les autres erreurs", async () => {
    server.use(http.get("http://backend.local/api/v1/public/sites", () => problem(502)));
    const { findSites } = await import("./queries");
    await expect(findSites({})).rejects.toMatchObject({ kind: "upstream" });
  });
});
