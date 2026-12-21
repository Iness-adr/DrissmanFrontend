// Le contrat de travail ne fait qu'ajouter à l'officiel, et chaque ajout est marqué (CLAUDE.md §1bis).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { findDifferences } from "./maquette-diff";

const read = (path: string) => readFileSync(path, "utf8");
const load = (text: string) => parse(text, { maxAliasCount: -1 }) as unknown;
const workingText = read("docs/api/drissman-openapi.maquette.yaml");

// Empreinte du contrat officiel 1.0.0-rc.1 (fins de ligne normalisées). Elle ne change que si l'équipe backend
// publie une nouvelle version : la mettre alors à jour dans le même commit, et le dire.
const OFFICIAL_SHA256 = "e6a321425cf1f50b08e9f28df359d3953308aceab6b7db42852372b10034c4b5";

describe("contrat officiel", () => {
  it("n'a pas été modifié", () => {
    const content = read("docs/api/drissman-openapi.yaml").replace(/\r/g, "");
    expect(createHash("sha256").update(content).digest("hex")).toBe(OFFICIAL_SHA256);
  });
});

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
