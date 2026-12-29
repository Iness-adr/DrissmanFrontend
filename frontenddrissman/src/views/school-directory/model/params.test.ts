import { describe, expect, it } from "vitest";
import { directoryHref, parseDirectory } from "./params";

describe("filtres de la liste des auto-écoles", () => {
  it("part d'une liste sans aucun filtre", () => {
    expect(parseDirectory({})).toEqual({ tab: "ecoles", view: "grille", city: "", categories: [], page: 0 });
    expect(directoryHref(parseDirectory({}))).toBe("/auto-ecoles");
  });
  it("lit les permis dans l'ordre, ignore les valeurs inconnues et répétées", () => {
    expect(parseDirectory({ permis: ["C", "A", "Z", "A"] }).categories).toEqual(["A", "C"]);
  });
  it("écrit l'adresse, avec une page comptée à partir de 1", () => {
    const search = parseDirectory({ ville: "Douala", permis: "B", page: "2", onglet: "offres", vue: "liste" });
    expect(search.page).toBe(1);
    expect(directoryHref(search)).toBe("/auto-ecoles?onglet=offres&vue=liste&ville=Douala&permis=B&page=2");
    expect(parseDirectory(Object.fromEntries(new URL(directoryHref(search), "http://a").searchParams))).toEqual(search);
  });
});
