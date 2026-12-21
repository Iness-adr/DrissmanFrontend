import { describe, expect, it } from "vitest";
import { homeHref, parseHome } from "./params";

describe("filtres de l'accueil", () => {
  it("reprend l'état de départ de la maquette", () => {
    expect(parseHome({})).toMatchObject({ tab: "ecoles", view: "grille", minRating: "4", verified: true, installments: false, page: 0 });
    expect(homeHref(parseHome({}))).toBe("/");
  });
  it("lit une case décochée après « Appliquer » et ignore une note inconnue", () => {
    expect(parseHome({ filtres: "1", note: "12" })).toMatchObject({ verified: false, minRating: "4" });
  });
  it("écrit l'adresse, avec une page comptée à partir de 1", () => {
    const search = parseHome({ filtres: "1", ville: "Douala", note: "3", page: "2", onglet: "offres" });
    expect(search.page).toBe(1);
    expect(parseHome(Object.fromEntries(new URL(homeHref(search), "http://a").searchParams))).toEqual(search);
  });
});
