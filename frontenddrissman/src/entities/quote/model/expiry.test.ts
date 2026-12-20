import { describe, expect, it } from "vitest";
import { isQuoteExpired } from "./expiry";

describe("isQuoteExpired", () => {
  it("expire à l'instant de fin (intervalle [début, fin[)", () => {
    const end = "2026-12-20T10:00:00Z";
    expect(isQuoteExpired(end, Date.parse(end) - 1)).toBe(false);
    expect(isQuoteExpired(end, Date.parse(end))).toBe(true);
  });
});
