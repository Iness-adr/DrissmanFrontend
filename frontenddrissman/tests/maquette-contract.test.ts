// Le contrat de travail complète l'officiel : chaque ajout est marqué, chaque écart porte la référence de l'arbitrage.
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
  it("marque chaque ajout et justifie chaque écart avec l'officiel", () => {
    expect(findDifferences(load(read("docs/api/drissman-openapi.yaml")), load(workingText))).toEqual([]);
  });

  it("accompagne chaque marque d'un commentaire « AJOUT MAQUETTE »", () => {
    const marks = workingText.match(/x-maquette-added:\s*true/g)?.length ?? 0;
    const comments = workingText.match(/# AJOUT MAQUETTE :/g)?.length ?? 0;
    expect(comments).toBeGreaterThanOrEqual(marks);
  });

  it("décrit chaque écart arbitré dans les demandes au backend", () => {
    const requests = read("docs/API-DEMANDES.md");
    const references = new Set(workingText.match(/(?<=: ')C-\d{2}(?= : )/g));
    expect(references.size).toBeGreaterThan(0);
    for (const reference of references) expect(requests).toContain(`| ${reference} |`);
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

  it("accepte une modification ou une suppression justifiée, et seulement celle-là", () => {
    const reason = "C-01 : raison";
    expect(findDifferences(official, { a: { enum: ["X"], type: "number", "x-maquette-changed": { type: reason } } })).toEqual([]);
    expect(findDifferences(official, { "x-maquette-changed": { a: reason } })).toEqual([]);
    expect(findDifferences(official, { a: { enum: ["Z"], type: "number", "x-maquette-changed": { type: reason } } })).toEqual(['supprimé : /a/enum/"X"', 'ajout non marqué : /a/enum/"Z"']);
  });

  it("justifie un seul élément d'un objet enfant, et contrôle les autres", () => {
    const parent = { properties: { x: { type: "string" }, y: { type: "string" } } };
    const mark = (key: string) => ({ "x-maquette-changed": { [key]: "C-01 : raison" } });
    expect(findDifferences(parent, { ...mark("properties/x"), properties: { y: { type: "string" } } })).toEqual([]);
    expect(findDifferences(parent, { ...mark("properties/x"), properties: {} })).toEqual(["supprimé : /properties/y"]);
    expect(findDifferences(parent, { ...mark("properties/x"), ...parent })).toEqual(["écart déclaré sans effet : /properties/x"]);
    expect(findDifferences(parent, { ...mark("absent/x"), ...parent })).toEqual(["écart déclaré sans effet : /absent/x"]);
  });

  it("refuse un écart sans référence d'arbitrage ou sans effet", () => {
    expect(findDifferences(official, { a: { enum: ["X"], type: "number", "x-maquette-changed": { type: "parce que" } } })).toEqual(["écart sans justification : /a/type"]);
    expect(findDifferences(official, { a: { enum: ["X"], type: "string", "x-maquette-changed": { type: "C-01 : raison" } } })).toEqual(["écart déclaré sans effet : /a/type"]);
  });
});
