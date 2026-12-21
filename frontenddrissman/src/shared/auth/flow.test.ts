// @vitest-environment node
import { http, HttpResponse } from "msw";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { server } from "../../../tests/mocks/server";
import { handleCallback, logout, startLogin } from "./flow";
import { getAuthSetup } from "./provider";
import { safeNextPath } from "./request";

beforeEach(() => {
  vi.stubEnv("AUTH_PROVIDER", "fake");
  vi.stubEnv("FAKE_KERNEL_URL", "http://kernel.local");
  vi.stubEnv("APP_BASE_URL", "http://app.local");
});

function begin(next = "/gerant") {
  const response = startLogin(new NextRequest(`http://0.0.0.0/login/start?next=${encodeURIComponent(next)}`));
  const location = new URL(response.headers.get("location")!);
  return { response, location, flow: response.cookies.get("__Host-drissman_login")! };
}

const callback = (query: string, flow: string) =>
  handleCallback(new NextRequest(`http://0.0.0.0/callback?${query}`, { headers: { cookie: `__Host-drissman_login=${encodeURIComponent(flow)}` } }));

describe("connexion", () => {
  it("renvoie vers le Kernel avec state, PKCE et une adresse de retour issue de APP_BASE_URL", () => {
    const { location, flow } = begin();
    expect(location.origin).toBe("http://kernel.local");
    expect(location.searchParams.get("redirect_uri")).toBe("http://app.local/callback");
    expect(location.searchParams.get("state")).toBe(JSON.parse(flow.value).state);
    expect(location.searchParams.get("code_challenge")).toBeTruthy();
    expect(location.search).not.toContain(JSON.parse(flow.value).verifier);
    expect(flow).toMatchObject({ httpOnly: true, secure: true, sameSite: "lax" });
  });

  it("pose un cookie de session HttpOnly, Secure, SameSite et ne met le jeton nulle part ailleurs", async () => {
    server.use(http.post("http://kernel.local/token", () => HttpResponse.json({ accessToken: "secret-token", expiresInSeconds: 60 })));
    const { flow } = begin();
    const response = await callback(`code=abc&state=${JSON.parse(flow.value).state}`, flow.value);
    expect(response.headers.get("location")).toBe("http://app.local/gerant");
    expect(response.cookies.get("__Host-drissman_session")).toMatchObject({ value: "secret-token", httpOnly: true, secure: true, sameSite: "lax", maxAge: 60 });
    expect(response.headers.get("location")).not.toContain("secret-token");
    expect(await response.text()).toBe("");
  });

  it("refuse un state différent, un code absent ou un échange en échec", async () => {
    server.use(http.post("http://kernel.local/token", () => new HttpResponse(null, { status: 400 })));
    const { flow } = begin();
    const state = JSON.parse(flow.value).state;
    for (const query of ["code=abc&state=other", `state=${state}`, `code=abc&state=${state}`]) {
      const response = await callback(query, flow.value);
      expect(response.headers.get("location")).toBe("http://app.local/login?error=1");
      expect(response.cookies.get("__Host-drissman_session")).toBeUndefined();
    }
  });

  it("n'accepte comme destination qu'un chemin interne", () => {
    for (const next of ["https://evil.cm", "//evil.cm", "/\\evil.cm", "/a\nb", "gerant", "", null]) {
      expect(safeNextPath(next)).toBe("/espace");
    }
    expect(JSON.parse(begin("//evil.cm").flow.value).next).toBe("/espace");
  });

  it("déconnecte seulement depuis nos pages", () => {
    const request = (site: string) => new NextRequest("http://app.local/logout", { method: "POST", headers: { "sec-fetch-site": site } });
    expect(logout(request("cross-site")).status).toBe(403);
    const response = logout(request("same-origin"));
    expect(response.status).toBe(303);
    expect(response.cookies.get("__Host-drissman_session")?.maxAge).toBe(0);
  });

  it("reste indisponible sans configuration", () => {
    vi.stubEnv("AUTH_PROVIDER", "");
    const response = startLogin(new NextRequest("http://app.local/login/start"));
    expect(response.headers.get("location")).toBe("http://app.local/login");
  });
});

describe("faux fournisseur de connexion", () => {
  it("est refusé en production sans accord explicite", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(getAuthSetup()).toBeNull();
    vi.stubEnv("ALLOW_FAKE_AUTH", "true");
    expect(getAuthSetup()).not.toBeNull();
    vi.unstubAllEnvs();
  });
});
