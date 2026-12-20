import { describe, expect, it } from "vitest";
import { parseSearch, searchHref, toSiteQuery } from "./params";

describe("recherche dans l'adresse", () => {
  it("fait l'aller-retour entre l'URL et les paramètres du contrat", () => {
    const search = parseSearch({ ville: " Douala ", quartier: "Akwa", permis: "B", lat: "4.05", lng: "9.7", rayon: "10", vue: "liste", page: "3" });
    expect(searchHref(search)).toBe("/sites?ville=Douala&quartier=Akwa&permis=B&lat=4.05&lng=9.7&rayon=10&vue=liste&page=3");
    expect(toSiteQuery(search)).toEqual({ city: "Douala", district: "Akwa", licenceCategory: "B", latitude: 4.05, longitude: 9.7, radiusMeters: 10000, page: 2, size: 12 });
  });

  it("ignore les valeurs vides, répétées ou invalides", () => {
    const search = parseSearch({ ville: "", permis: "Z", lat: "999", lng: "9", page: "-1", quartier: ["a", "b"] });
    expect(search).toEqual({ view: "grille", page: 0 });
    expect(searchHref(search)).toBe("/sites");
  });
});
