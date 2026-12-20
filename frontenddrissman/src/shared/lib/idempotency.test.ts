import { describe, expect, it, vi } from "vitest";
import { formatDuration } from "./duration";
import { createIdempotencyIntent, createStoredIntent } from "./idempotency";
import { pageQuery, sortToParam } from "./pagination";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("createIdempotencyIntent", () => {
  it("garde la même clé jusqu'à un renouvellement volontaire", () => {
    const intent = createIdempotencyIntent();
    const first = intent.key;
    expect(first).toMatch(UUID_V4);
    expect(intent.key).toBe(first);
    intent.renew();
    expect(intent.key).not.toBe(first);
  });

  it("produit un UUID v4 sans crypto.randomUUID (contexte non sécurisé)", () => {
    vi.stubGlobal("crypto", { getRandomValues: crypto.getRandomValues.bind(crypto) });
    expect(createIdempotencyIntent().key).toMatch(UUID_V4);
    vi.unstubAllGlobals();
  });
});

describe("formatDuration", () => {
  it("formate des minutes", () => {
    expect([0, 45, 60, 90, 125].map(formatDuration)).toEqual(["0 min", "45 min", "1 h", "1 h 30", "2 h 05"]);
    expect(() => formatDuration(1.5)).toThrow(RangeError);
  });
});

describe("pageQuery", () => {
  it("produit le paramètre sort du contrat", () => {
    expect(sortToParam({ field: "createdAt", direction: "asc" })).toBe("createdAt");
    expect(sortToParam({ field: "createdAt", direction: "desc" })).toBe("-createdAt");
    expect(sortToParam(null)).toBeUndefined();
  });

  it("borne page et size et construit sort", () => {
    expect(pageQuery()).toEqual({ page: 0, size: 20 });
    expect(pageQuery({ page: -2, size: 500, sort: { field: "createdAt", direction: "desc" } })).toEqual({ page: 0, size: 100, sort: "-createdAt" });
  });
});

describe("createStoredIntent", () => {
  it("retrouve la même clé après un rechargement, jusqu'à clear()", () => {
    const first = createStoredIntent("test:pay");
    const key = first.key;
    expect(createStoredIntent("test:pay").key).toBe(key);
    expect(createStoredIntent("test:other").key).not.toBe(key);
    first.renew();
    expect(createStoredIntent("test:pay").key).toBe(first.key);
    first.clear();
    expect(createStoredIntent("test:pay").key).not.toBe(key);
  });
});
