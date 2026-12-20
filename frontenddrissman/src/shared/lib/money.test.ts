import { describe, expect, it } from "vitest";
import { formatMoney } from "./money";

describe("formatMoney", () => {
  it("groupe les milliers et ajoute FCFA, avec des espaces insécables", () => {
    expect(formatMoney(280000)).toBe("280\u00a0000\u00a0FCFA");
    expect(formatMoney(1250000)).toBe("1\u00a0250\u00a0000\u00a0FCFA");
    expect(formatMoney(0)).toBe("0\u00a0FCFA");
  });

  it("refuse un montant avec décimale, négatif ou non numérique", () => {
    for (const amount of [1000.5, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => formatMoney(amount)).toThrow(RangeError);
    }
  });
});
