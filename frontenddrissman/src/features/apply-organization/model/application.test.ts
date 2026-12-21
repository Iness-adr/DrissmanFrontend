import { describe, expect, it } from "vitest";
import { applicationErrors } from "./application";

const VALID = { legalName: "Auto-école SARL", tradeName: "", approvalNumber: "AGR-1", line: "Rue", city: "Douala", phone: "+237600000000", email: "a@example.org" };

describe("demande d'inscription d'une auto-école", () => {
  it("accepte une demande complète, sans nom commercial", () => {
    expect(applicationErrors(VALID)).toEqual({});
  });
  it("signale chaque champ en défaut", () => {
    expect(Object.keys(applicationErrors({ ...VALID, legalName: " ", email: "faux" }))).toEqual(["legalName", "email"]);
  });
});
