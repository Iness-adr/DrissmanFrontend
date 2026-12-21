import { describe, expect, it } from "vitest";
import { applySlot, parseSlot, type SlotValues } from "./slot";

const values: SlotValues = { instructorId: "i1", vehicleId: "v1", date: "2027-01-15", time: "09:00", duration: "120" };

describe("créneau", () => {
  it("calcule la fin à partir de la durée, en UTC", () => {
    expect(parseSlot(values).slot).toMatchObject({ startsAt: "2027-01-15T08:00:00.000Z", endsAt: "2027-01-15T10:00:00.000Z" });
  });
  it("exige les ressources et une durée positive", () => {
    expect(Object.keys(parseSlot({ ...values, instructorId: "", duration: "0" }).errors ?? {})).toEqual(["instructorId", "duration"]);
  });
  it("reprend une alternative du serveur", () => {
    expect(applySlot(values, { startsAt: "2027-01-16T13:00:00Z", endsAt: "2027-01-16T14:00:00Z", vehicleId: "v2" })).toEqual({ instructorId: "i1", vehicleId: "v2", date: "2027-01-16", time: "14:00", duration: "60" });
  });
});
