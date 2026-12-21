import { describe, expect, it } from "vitest";
import { dossiersHref, parseFilters } from "./filters";

describe("filtres des dossiers", () => {
  it("garde les valeurs du contrat et ignore le reste", () => {
    expect(parseFilters({ fileStatus: "INCOMPLETE", status: "x" })).toEqual({ fileStatus: "INCOMPLETE" });
    expect(parseFilters({})).toEqual({});
  });
  it("écrit l'adresse avec les filtres et la page", () => {
    expect(dossiersHref({ fileStatus: "COMPLETE" }, 2)).toBe("/secretaire/dossiers?fileStatus=COMPLETE&page=2");
    expect(dossiersHref({}, 0)).toBe("/secretaire/dossiers");
  });
});

describe("recherche d'un dossier", () => {
  it("garde le nom saisi, sans les espaces", () => {
    expect(parseFilters({ q: "  Alpha " })).toEqual({ q: "Alpha" });
    expect(parseFilters({ q: "   " })).toEqual({});
  });
});
