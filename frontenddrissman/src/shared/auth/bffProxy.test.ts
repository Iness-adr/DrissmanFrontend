// @vitest-environment node
import { http, HttpResponse } from "msw";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { server } from "../../../tests/mocks/server";
import { proxyBffRequest } from "./bffProxy";

const COOKIE = "__Host-drissman_session=secret-token";
const SITE = ["api", "v1", "sites", "s1"];

function call(path: string[], init: { method?: string; headers?: Record<string, string>; body?: string; search?: string } = {}) {
  const { search = "", ...rest } = init;
  return proxyBffRequest(new NextRequest(`http://app.local/api/bff/${path.join("/")}${search}`, rest), path);
}

function capture(reply: () => Response = () => HttpResponse.json({ ok: true })) {
  const seen: Request[] = [];
  server.use(
    http.all("http://backend.local/*", ({ request }) => {
      seen.push(request.clone());
      return reply();
    })
  );
  return seen;
}

beforeEach(() => {
  vi.stubEnv("DRISSMAN_API_URL", "http://backend.local");
});

describe("relais BFF", () => {
  it("ajoute le jeton du cookie et ne relaie que la liste blanche", async () => {
    const seen = capture();
    await call(["api", "v1", "enrollments", "e1", "payments"], {
      method: "POST",
      search: "?page=1",
      body: '{"a":1}',
      headers: {
        cookie: COOKIE,
        "sec-fetch-site": "same-origin",
        "content-type": "application/json",
        "idempotency-key": "k1",
        "if-match": '"v1"',
        authorization: "Bearer forged",
        "x-tenant-id": "forged",
        "x-organization-id": "forged",
        "x-agency-id": "forged",
        "x-api-key": "forged",
        "x-forwarded-for": "1.2.3.4"
      }
    });
    const sent = seen[0]!;
    expect(sent.url).toBe("http://backend.local/api/v1/enrollments/e1/payments?page=1");
    expect(sent.headers.get("authorization")).toBe("Bearer secret-token");
    expect(sent.headers.get("idempotency-key")).toBe("k1");
    expect(sent.headers.get("if-match")).toBe('"v1"');
    for (const name of ["cookie", "x-tenant-id", "x-organization-id", "x-agency-id", "x-api-key", "x-forwarded-for"]) {
      expect(sent.headers.get(name), name).toBeNull();
    }
    expect(await sent.text()).toBe('{"a":1}');
  });

  it("n'envoie pas d'Authorization sans cookie, même si le navigateur en fournit une", async () => {
    const seen = capture();
    await call(["api", "v1", "public", "sites"], { headers: { authorization: "Bearer forged" } });
    expect(seen[0]!.headers.has("authorization")).toBe(false);
  });

  it("ne renvoie jamais le jeton ni les en-têtes sensibles du backend", async () => {
    capture(
      () =>
        new HttpResponse('{"ok":true}', {
          headers: { "Content-Type": "application/json", ETag: '"v2"', "Set-Cookie": "a=b", Authorization: "Bearer secret-token", "X-Internal": "x" }
        })
    );
    const response = await call(SITE, { headers: { cookie: COOKIE } });
    expect([...response.headers.keys()].sort()).toEqual(["cache-control", "content-security-policy", "content-type", "etag", "x-content-type-options"]);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.text()).not.toContain("secret-token");
  });

  it("empêche l'exécution d'un fichier téléchargé, sans gêner la lecture d'un PDF", async () => {
    capture(() => new HttpResponse("<script></script>", { headers: { "Content-Type": "text/html" } }));
    expect((await call(SITE)).headers.get("content-security-policy")).toContain("sandbox");
    capture(() => new HttpResponse("%PDF", { headers: { "Content-Type": "application/pdf" } }));
    expect((await call(SITE)).headers.get("content-security-policy")).toBeNull();
  });

  it.each([
    ["api", "v1", "integrations", "payment-notifications"],
    ["api", "v1", "Integrations", "vehicle-positions"],
    ["api", "v1", "integrations;x", "payment-notifications"],
    ["api", "v1", "sites", "..", "integrations"],
    ["api", "v1", "%2e%2e", "x"],
    ["api", "v1", "a/b"],
    ["actuator", "health"],
    ["api", "v2", "sites"],
    ["api", "v1"]
  ])("refuse le chemin %s/%s/%s sans appeler le backend", async (...path) => {
    const seen = capture();
    expect((await call(path)).status).toBe(404);
    expect(seen).toHaveLength(0);
  });

  it.each<Record<string, string>>([
    { "sec-fetch-site": "cross-site" },
    { "sec-fetch-site": "same-site" },
    { origin: "https://evil.yowyob.com", host: "app.local" },
    {}
  ])("refuse une écriture venant d'ailleurs (%o)", async headers => {
    const seen = capture();
    expect((await call(SITE, { method: "PATCH", headers: { cookie: COOKIE, ...headers } })).status).toBe(403);
    expect(seen).toHaveLength(0);
  });

  it("accepte une écriture de la même origine sans Sec-Fetch-Site", async () => {
    capture();
    const response = await call(SITE, { method: "DELETE", headers: { origin: "http://app.local", host: "app.local" } });
    expect(response.status).toBe(200);
  });

  it("refuse un corps trop gros, annoncé ou réel, sans appeler le backend", async () => {
    const seen = capture();
    const write = { method: "POST", headers: { "sec-fetch-site": "same-origin", cookie: COOKIE } };
    const announced = await call(SITE, { ...write, headers: { ...write.headers, "content-length": String(11 * 1024 * 1024) }, body: "x" });
    const real = await call(SITE, { ...write, body: "x".repeat(10 * 1024 * 1024 + 1) });
    expect([announced.status, real.status]).toEqual([413, 413]);
    expect(seen).toHaveLength(0);
  });

  it("efface la session sur un 401 du backend", async () => {
    capture(() => new HttpResponse(null, { status: 401 }));
    const response = await call(SITE, { headers: { cookie: COOKIE } });
    expect(response.headers.get("set-cookie")).toMatch(/__Host-drissman_session=;.*Max-Age=0/);
  });

  it("ne suit pas une redirection et signale un backend injoignable en problem+json", async () => {
    capture(() => new HttpResponse(null, { status: 302, headers: { Location: "http://elsewhere.local" } }));
    expect((await call(SITE)).status).toBe(502);
    capture(() => HttpResponse.error());
    const response = await call(SITE);
    expect(response.headers.get("content-type")).toBe("application/problem+json");
    expect(response.status).toBe(502);
  });
});

describe("limite de débit des écritures publiques", () => {
  it("répond 429 à la sixième écriture de la même adresse en une minute", async () => {
    vi.stubEnv("DRISSMAN_API_URL", "http://backend.limit");
    server.use(http.post("http://backend.limit/*", () => new HttpResponse(null, { status: 202 })));
    const send = () =>
      proxyBffRequest(new NextRequest("http://app.local/api/bff/api/v1/public/contact-messages", { method: "POST", headers: { "sec-fetch-site": "same-origin", "x-forwarded-for": "203.0.113.9" } }), ["api", "v1", "public", "contact-messages"]);
    const statuses: number[] = [];
    for (let index = 0; index < 6; index += 1) statuses.push((await send()).status);
    expect(statuses).toEqual([202, 202, 202, 202, 202, 429]);
  });
});
