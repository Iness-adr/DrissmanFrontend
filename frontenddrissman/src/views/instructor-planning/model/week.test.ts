import { describe, expect, it } from "vitest";
import { weekOf } from "./week";

describe("semaine du planning", () => {
  it("commence le lundi, dimanche compris", () => {
    const week = weekOf("2026-12-27", "2026-12-21"); // un dimanche
    expect([week.days[0], week.days[6]]).toEqual(["2026-12-21", "2026-12-27"]);
    expect([week.previous, week.next]).toEqual(["2026-12-20", "2027-01-03"]);
  });
  it("ignore une date invalide", () => {
    expect(weekOf("demain", "2026-12-21").day).toBe("2026-12-21");
  });
});
