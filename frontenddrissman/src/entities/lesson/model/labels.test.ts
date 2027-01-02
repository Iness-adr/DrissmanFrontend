import { describe, expect, it } from "vitest";
import { canReportAbsence, pastWindow, planningWindow } from "./labels";

describe("planning", () => {
  it("construit une fenêtre UTC de n jours", () => {
    expect(planningWindow(Date.parse("2026-12-20T10:00:00Z"), 14)).toEqual({ from: "2026-12-20T10:00:00.000Z", to: "2027-01-03T10:00:00.000Z" });
  });
  it("les séances passées s'arrêtent à maintenant et remontent à douze mois", () => {
    expect(pastWindow(Date.parse("2026-12-20T10:00:00Z"))).toEqual({ from: "2025-12-20T10:00:00.000Z", to: "2026-12-20T10:00:00.000Z" });
  });
  it("ne propose le signalement que pour une séance planifiée", () => {
    expect(canReportAbsence({ status: "PLANNED" })).toBe(true);
    for (const status of ["IN_PROGRESS", "COMPLETED", "CANCELLED", "ABSENT"]) expect(canReportAbsence({ status })).toBe(false);
  });
});
