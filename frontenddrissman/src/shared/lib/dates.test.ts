import { afterEach, describe, expect, it, vi } from "vitest";

async function loadDates() {
  vi.resetModules();
  return import("./dates");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("dates", () => {
  it("convertit l'UTC en heure de Douala (UTC+1), y compris au passage de minuit", async () => {
    const { formatDateTime } = await loadDates();
    expect(formatDateTime("2027-01-15T08:00:00Z")).toBe("15/01/2027 09:00");
    expect(formatDateTime("2026-12-31T23:30:00Z")).toBe("01/01/2027 00:30");
  });

  // Le Cameroun n'a pas d'heure d'été : un changement d'heure du navigateur ne doit rien décaler.
  it.each(["Europe/Paris", "America/New_York"])("ignore le changement d'heure du fuseau %s", async zone => {
    vi.stubEnv("TZ", zone);
    const { formatTime } = await loadDates();
    for (const day of ["2027-03-13", "2027-03-15", "2027-03-27", "2027-03-29"]) {
      expect(formatTime(`${day}T01:30:00Z`)).toBe("02:30");
    }
  });

  it("affiche un créneau, avec les deux dates s'il change de jour", async () => {
    const { formatSlot } = await loadDates();
    expect(formatSlot({ startsAt: "2027-01-15T08:00:00Z", endsAt: "2027-01-15T09:00:00Z" })).toBe("15/01/2027, 09:00 – 10:00");
    expect(formatSlot({ startsAt: "2027-01-15T22:00:00Z", endsAt: "2027-01-15T23:30:00Z" })).toBe("15/01/2027 23:00 – 16/01/2027 00:30");
  });

  it("traite les créneaux comme [début, fin[", async () => {
    const { isWithinSlot, slotsOverlap } = await loadDates();
    const slot = { startsAt: "2027-01-15T08:00:00Z", endsAt: "2027-01-15T09:00:00Z" };
    expect(isWithinSlot(slot.startsAt, slot)).toBe(true);
    expect(isWithinSlot(slot.endsAt, slot)).toBe(false);
    expect(slotsOverlap(slot, { startsAt: slot.endsAt, endsAt: "2027-01-15T10:00:00Z" })).toBe(false);
    expect(slotsOverlap(slot, { startsAt: "2027-01-15T08:59:00Z", endsAt: "2027-01-15T10:00:00Z" })).toBe(true);
  });

  it("refuse une date sans fuseau ou invalide", async () => {
    const { formatDate } = await loadDates();
    expect(() => formatDate("2027-01-15T08:00:00")).toThrow(RangeError);
    expect(() => formatDate("pas une date Z")).toThrow(RangeError);
  });
});

describe("formatCalendarDate", () => {
  const formatCalendarDate = (value: string) => loadDates().then(dates => dates.formatCalendarDate(value));
  it("affiche le jour tel quel, sans décalage de fuseau", async () => {
    expect(await formatCalendarDate("2027-01-15")).toBe("15/01/2027");
    expect(await formatCalendarDate("2027-12-31")).toBe("31/12/2027");
  });
  it("refuse une date avec heure", async () => {
    await expect(formatCalendarDate("2027-01-15T23:00:00Z")).rejects.toThrow(RangeError);
  });
});

describe("saisie à l'heure de Douala", () => {
  it("convertit vers l'UTC et inversement, y compris au changement de jour", async () => {
    const { doualaToIso, isoToDouala } = await loadDates();
    expect(doualaToIso("2027-01-15", "09:00")).toBe("2027-01-15T08:00:00.000Z");
    expect(doualaToIso("2027-01-15", "00:30")).toBe("2027-01-14T23:30:00.000Z");
    expect(isoToDouala("2027-01-14T23:30:00Z")).toEqual({ date: "2027-01-15", time: "00:30" });
    expect(() => doualaToIso("", "")).toThrow(RangeError);
  });
});
