import { describe, expect, it } from "vitest";
import { lastMonths } from "./months";

describe("lastMonths", () => {
  it("finit par le mois en cours et passe d'une année à l'autre", () => {
    const months = lastMonths(new Date("2027-01-15T10:00:00Z"), 3);
    expect(months.map(month => month.from)).toEqual(["2026-11-01", "2026-12-01", "2027-01-01"]);
    expect(months[2]!.to).toBe("2027-01-31");
  });
});
