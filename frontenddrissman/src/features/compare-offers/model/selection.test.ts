import { describe, expect, it } from "vitest";
import { cleanOfferIds, comparisonHref } from "./ids";
import { readSelection, writeSelection } from "./selection";

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

describe("sélection à comparer", () => {
  it("garde au plus trois identifiants valides et distincts", () => {
    expect(cleanOfferIds([id(1), "x", id(1), id(2), id(3), id(4)])).toEqual([id(1), id(2), id(3)]);
    expect(cleanOfferIds(undefined)).toEqual([]);
  });

  it("se conserve et se traduit en adresse partageable", () => {
    writeSelection([id(1), id(2)]);
    expect(readSelection()).toEqual([id(1), id(2)]);
    expect(comparisonHref(readSelection())).toBe(`/comparateur?offre=${id(1)}&offre=${id(2)}`);
    writeSelection([]);
  });
});
