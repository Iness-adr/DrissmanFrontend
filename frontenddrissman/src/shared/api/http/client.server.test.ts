// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { server } from "../../../../tests/mocks/server";

describe("client d'API côté serveur", () => {
  it("appelle directement DRISSMAN_API_URL, sans barre oblique en double", async () => {
    vi.stubEnv("DRISSMAN_API_URL", "http://backend.local/");
    let url = "";
    server.use(
      http.get("http://backend.local/api/v1/public/sites", ({ request }) => {
        url = request.url;
        return HttpResponse.json({ items: [], page: 0, size: 20, totalItems: 0 });
      })
    );
    const { searchSites } = await import("..");
    await searchSites();
    expect(url).toBe("http://backend.local/api/v1/public/sites");
  });
});
