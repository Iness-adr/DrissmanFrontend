import { describe, expect, it } from "vitest";
import { findEntry, menuFor } from "./navigation";
import { isPhaseEnabled } from "./phases";

describe("menu par rôle et par phase", () => {
  it("n'active que le MVP", () => {
    expect([isPhaseEnabled("MVP"), isPhaseEnabled("APRES_MVP"), isPhaseEnabled("SEMESTRE_2")]).toEqual([true, false, false]);
  });

  it("masque les entrées des phases inactives", () => {
    expect(menuFor("GERANT").map(item => item.slug)).toEqual(["finances", "planning", "flotte", "offres", "inscriptions", "personnel"]);
    expect(findEntry("GERANT", "examens")).toBeUndefined();
    expect(findEntry("MONITEUR", "offres")).toBeUndefined();
    expect(findEntry("ELEVE", "paiements")?.label).toBe("Paiements");
  });
});
