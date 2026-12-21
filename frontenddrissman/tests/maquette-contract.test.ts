// Le contrat de travail ne fait qu'ajouter à l'officiel, et chaque ajout est marqué (CLAUDE.md §1bis).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { findDifferences } from "./maquette-diff";

const read = (path: string) => readFileSync(path, "utf8");
const load = (text: string) => parse(text, { maxAliasCount: -1 }) as unknown;
const workingText = read("docs/api/drissman-openapi.maquette.yaml");

describe("contrat de travail", () => {
  it("ne supprime ni ne modifie rien de l'officiel, et marque chaque ajout", () => {
    expect(findDifferences(load(read("docs/api/drissman-openapi.yaml")), load(workingText))).toEqual([]);
  });

  it("accompagne chaque marque d'un commentaire « AJOUT MAQUETTE »", () => {
    const marks = workingText.match(/x-maquette-added:\s*true/g)?.length ?? 0;
    const comments = workingText.match(/# AJOUT MAQUETTE :/g)?.length ?? 0;
    expect(comments).toBeGreaterThanOrEqual(marks);
  });
});

describe("findDifferences", () => {
  const official = { a: { enum: ["X"], type: "string" } };

  it("accepte un ajout marqué, sur l'élément ajouté ou sur son parent", () => {
    expect(findDifferences(official, { a: { enum: ["X"], type: "string" }, b: { "x-maquette-added": true } })).toEqual([]);
    expect(findDifferences(official, { a: { enum: ["X", "Y"], type: "string", "x-maquette-added": true } })).toEqual([]);
  });

  it("refuse une suppression, une modification et un ajout non marqué", () => {
    expect(findDifferences(official, {})).toEqual(["supprimé : /a"]);
    expect(findDifferences(official, { a: { enum: ["Z"], type: "number" } })).toEqual(['supprimé : /a/enum/"X"', 'ajout non marqué : /a/enum/"Z"', "modifié : /a/type"]);
    expect(findDifferences(official, { a: { enum: ["X"], type: "string" }, b: 1 })).toEqual(["ajout non marqué : /b"]);
  });
});
