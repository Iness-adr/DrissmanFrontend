import { describe, expect, it } from "vitest";
import { bookedMinutes, vehicleState } from "./state";

const now = Date.parse("2027-01-15T10:00:00Z");
const off = (startsAt: string, endsAt: string, reason: string) => ({ startsAt, endsAt, reason });

describe("état d'un véhicule", () => {
  it("disponible, indisponible maintenant, ou bientôt indisponible", () => {
    expect(vehicleState([], now)).toBe("Disponible");
    expect(vehicleState([off("2027-01-15T08:00:00Z", "2027-01-15T12:00:00Z", "Vidange")], now)).toBe("Indisponible jusqu’au 15/01/2027 13:00 : Vidange");
    expect(vehicleState([off("2027-01-16T08:00:00Z", "2027-01-16T12:00:00Z", "Freins")], now)).toBe("Disponible, puis indisponible à partir du 16/01/2027 09:00 : Freins");
  });

  it("une indisponibilité qui se termine à l'instant ne compte plus", () => {
    expect(vehicleState([off("2027-01-15T08:00:00Z", "2027-01-15T10:00:00Z", "Vidange")], now)).toBe("Disponible");
  });

  it("ne compte que les séances planifiées ou en cours", () => {
    const lesson = (status: "PLANNED" | "IN_PROGRESS" | "CANCELLED" | "COMPLETED") => ({ status, durationMinutes: 60 });
    expect(bookedMinutes([lesson("PLANNED"), lesson("IN_PROGRESS"), lesson("CANCELLED"), lesson("COMPLETED")])).toBe(120);
  });
});
