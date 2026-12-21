import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import * as api from "@/shared/api";
import { CONTRACT_MOCKS } from "../../src/shared/api/generated/mocks.gen";
import { mockHandlers } from "./contract";
import { server } from "./server";

type Operation = { operationId: string; "x-phase": string; tags: string[] };
const contract = parse(readFileSync("docs/api/drissman-openapi.maquette.yaml", "utf8"), { maxAliasCount: -1 }) as {
  paths: Record<string, Record<string, Operation>>;
};
const operations = Object.values(contract.paths).flatMap(item => Object.values(item));
const integrations = operations.filter(operation => operation.tags?.includes("Intégrations")).map(operation => operation.operationId);

describe("API simulée", () => {
  it("couvre chaque opération MVP hors intégrations", () => {
    const expected = operations.filter(o => o["x-phase"] === "MVP" && !integrations.includes(o.operationId)).map(o => o.operationId);
    expect(CONTRACT_MOCKS.map(mock => mock.operationId).sort()).toEqual(expected.sort());
  });

  it("n'expose aucune opération d'intégration", () => {
    expect(integrations.length).toBeGreaterThan(0);
    for (const id of integrations) expect(api).not.toHaveProperty(id);
  });

  it("répond à chaque opération avec le statut du contrat", async () => {
    server.use(...mockHandlers);
    for (const mock of CONTRACT_MOCKS) {
      const path = mock.path.replace(/\{\w+\}/g, "x").replace("/offers/x/compare", "/offers/compare");
      const response = await fetch(`http://mock.local${path}`, { method: mock.method.toUpperCase() });
      expect(response.status, mock.operationId).toBe(mock.status);
    }
  });
});
