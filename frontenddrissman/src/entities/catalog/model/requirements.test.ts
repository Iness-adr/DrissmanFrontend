import { describe, expect, it } from "vitest";
import type { DocumentRequirement } from "@/shared/api";
import { documentsInForce, upcomingRequirements } from "./requirements";

const list = (versionNumber: number, effectiveFrom: string, documents: DocumentRequirement["documents"]): DocumentRequirement => ({ licenceCategory: "B", versionNumber, effectiveFrom, documents });

describe("pièces exigées par permis", () => {
  const all = [list(2, "2027-02-01T00:00:00Z", ["PHOTO"]), list(1, "2026-01-01T00:00:00Z", ["PHOTO", "OTHER"])];
  it("ne change la liste en vigueur qu'à la date d'effet", () => {
    expect(documentsInForce(all, Date.parse("2027-01-31T23:00:00Z"))).toEqual({ B: ["PHOTO", "OTHER"] });
    expect(documentsInForce(all, Date.parse("2027-02-01T00:00:00Z"))).toEqual({ B: ["PHOTO"] });
  });
  it("annonce les listes à venir", () => {
    expect(upcomingRequirements(all, Date.parse("2027-01-01T00:00:00Z")).map(item => item.versionNumber)).toEqual([2]);
    expect(upcomingRequirements(all, Date.parse("2027-03-01T00:00:00Z"))).toEqual([]);
  });
});
