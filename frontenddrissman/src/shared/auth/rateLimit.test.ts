import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rateLimit";

describe("limite de débit", () => {
  it("bloque au-delà du quota puis repart à la fenêtre suivante", () => {
    const allow = createRateLimiter(2, 1000);
    expect([allow("a", 0), allow("a", 10), allow("a", 20)]).toEqual([true, true, false]);
    expect(allow("b", 20)).toBe(true);
    expect(allow("a", 1000)).toBe(true);
  });
});
