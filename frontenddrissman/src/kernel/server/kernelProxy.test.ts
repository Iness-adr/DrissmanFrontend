// @vitest-environment node
import { http, HttpResponse } from "msw";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { server } from "../../../tests/mocks/server";
import { proxyKernelRequest } from "./kernelProxy";

const call = (path: string[], init: { method?: string; headers?: Record<string, string> } = {}) =>
  proxyKernelRequest(new NextRequest(`http://app.local/api/kernel/${path.join("/")}`, init), path);

function capture() {
  const seen: Headers[] = [];
  server.use(
    http.all("https://kernel.local/*", ({ request }) => {
      seen.push(request.headers);
      return HttpResponse.json({}, { headers: { "Set-Cookie": "kernel=1" } });
    })
  );
  vi.stubEnv("KERNEL_BASE_URL", "https://kernel.local");
  vi.stubEnv("KERNEL_API_KEY", "cle-de-test");
  vi.stubEnv("KERNEL_TENANT_ID", "tenant-serveur");
  return seen;
}

afterEach(() => vi.unstubAllEnvs());

describe("relais du Kernel", () => {
  it("est fermé sans périmètre déclaré", async () => {
    const seen = capture();
    vi.stubEnv("KERNEL_ALLOWED_PATH_PREFIXES", "");
    expect((await call(["api", "auth", "me"])).status).toBe(403);
    expect(seen).toHaveLength(0);
  });

  it("ne relaie ni jeton, ni organisation, ni tenant du navigateur, et retire les cookies", async () => {
    const seen = capture();
    vi.stubEnv("KERNEL_ALLOWED_PATH_PREFIXES", "api/auth/");
    const response = await call(["api", "auth", "me"], { headers: { authorization: "Bearer vole", "x-organization-id": "autre", "x-tenant-id": "autre", "x-api-key": "fausse" } });
    expect(response.status).toBe(200);
    expect(seen[0]!.get("authorization")).toBeNull();
    expect(seen[0]!.get("x-organization-id")).toBeNull();
    expect(seen[0]!.get("x-tenant-id")).toBe("tenant-serveur");
    expect(seen[0]!.get("x-api-key")).toBe("cle-de-test");
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("refuse un chemin détourné et une écriture venue d'un autre site", async () => {
    const seen = capture();
    vi.stubEnv("KERNEL_ALLOWED_PATH_PREFIXES", "api/auth/");
    expect((await call(["api", "auth", "..", "admin"])).status).toBe(403);
    expect((await call(["api", "auth", "%2e%2e"])).status).toBe(403);
    expect((await call(["api", "auth", "x"], { method: "POST", headers: { "sec-fetch-site": "cross-site" } })).status).toBe(403);
    expect(seen).toHaveLength(0);
  });
});
