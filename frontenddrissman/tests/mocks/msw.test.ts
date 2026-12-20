import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "./server";

describe("MSW", () => {
  it("répond avec le handler par défaut", async () => {
    const response = await fetch("http://mock.local/ping");
    expect(await response.json()).toEqual({ status: "ok" });
  });

  it("permet de surcharger un handler pour un test", async () => {
    server.use(http.get("http://mock.local/ping", () => HttpResponse.json({ status: "ko" }, { status: 503 })));
    const response = await fetch("http://mock.local/ping");
    expect(response.status).toBe(503);
  });
});
