import { describe, expect, it } from "vitest";
import { formatAddress, formatDistance, formatRating, weekHours } from "./format";

describe("fiche de site", () => {
  it("ordonne les horaires par jour et réunit les plages", () => {
    expect(
      weekHours([
        { day: "SATURDAY", opensAt: "08:00", closesAt: "12:00" },
        { day: "MONDAY", opensAt: "14:00", closesAt: "18:00" },
        { day: "MONDAY", opensAt: "08:00", closesAt: "12:00" }
      ])
    ).toEqual([
      { day: "Lundi", ranges: "08:00 – 12:00, 14:00 – 18:00" },
      { day: "Samedi", ranges: "08:00 – 12:00" }
    ]);
  });

  it("formate adresse, distance et note", () => {
    expect(formatAddress({ line: "Rue 1", city: "Douala" })).toBe("Rue 1, Douala");
    expect([formatDistance(350), formatDistance(2140)]).toEqual(["350 m", "2,1 km"]);
    expect(formatRating(4.66)).toBe("4,7");
  });
});
