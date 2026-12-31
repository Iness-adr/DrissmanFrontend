import { describe, expect, it } from "vitest";
import { parseSearch, searchHref, toSiteQuery } from "./params";

describe("recherche dans l'adresse", () => {
  it("fait l'aller-retour entre l'URL et les paramètres du contrat", () => {
    const search = parseSearch({ ville: " Douala ", quartier: "Akwa", permis: ["B", "A"], lat: "4.05", lng: "9.7", rayon: "10", page: "3" });
    expect(searchHref(search)).toBe("/sites?ville=Douala&quartier=Akwa&permis=A&permis=B&lat=4.05&lng=9.7&rayon=10&page=3");
    expect(toSiteQuery(search)).toEqual({ city: "Douala", district: "Akwa", licenceCategories: ["A", "B"], latitude: 4.05, longitude: 9.7, radiusMeters: 10000, sort: "relevance", page: 2, size: 12 });
  });

  it("transmet les filtres des maquettes et le tri", () => {
    const search = parseSearch({ prix: "300000", note: "4", echelonne: "1", ouvert: "1", verifie: "1", tri: "price" });
    expect(toSiteQuery(search)).toMatchObject({ maxPrice: 300000, minRating: 4, installments: true, openNow: true, verified: true, sort: "price" });
    expect(searchHref(search)).toBe("/sites?prix=300000&note=4&echelonne=1&ouvert=1&verifie=1&tri=price");
  });

  it("ignore l'ancien filtre « Frais d'examen inclus » d'un lien enregistré (décision 3)", () => {
    expect(searchHref(parseSearch({ ville: "Douala", examen: "1" }))).toBe("/sites?ville=Douala");
  });

  it("ignore les valeurs vides, répétées ou invalides, et un curseur de prix au maximum", () => {
    const search = parseSearch({ ville: "", permis: "Z", lat: "999", lng: "9", page: "-1", quartier: ["a", "b"], prix: "500000" });
    expect(searchHref(search)).toBe("/sites");
  });
});
