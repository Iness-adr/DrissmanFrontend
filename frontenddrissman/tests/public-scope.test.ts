// @vitest-environment node
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

const PUBLIC_CODE = [
  "app/(public)",
  "app/sitemap.ts",
  "app/robots.ts",
  "src/views/home",
  "src/views/site-search",
  "src/views/site-detail",
  "src/views/site-offers",
  "src/views/offer-detail",
  "src/views/offer-comparison",
  "src/entities/site",
  "src/entities/offer",
  "src/features/search-sites",
  "src/features/compare-offers"
];

const contract = parse(readFileSync("docs/api/drissman-openapi.maquette.yaml", "utf8"), { maxAliasCount: -1 }) as {
  paths: Record<string, Record<string, { operationId: string; tags: string[] }>>;
};
const operations = Object.values(contract.paths).flatMap(item => Object.values(item));
const all = new Set(operations.map(operation => operation.operationId));
const showcase = new Set(operations.filter(operation => operation.tags?.includes("Vitrine")).map(operation => operation.operationId));

function files(path: string): string[] {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path).flatMap(name => files(join(path, name)));
}

describe("périmètre de la vitrine", () => {
  it("n'appelle que des opérations « Vitrine » du contrat", () => {
    const used = new Set<string>();
    for (const file of PUBLIC_CODE.flatMap(files).filter(file => /\.tsx?$/.test(file) && !file.includes(".test."))) {
      for (const [, names] of readFileSync(file, "utf8").matchAll(/import\s*\{([^}]*)\}\s*from\s*"@\/shared\/api"/g)) {
        for (const name of names!.split(",").map(part => part.trim())) if (all.has(name)) used.add(name);
      }
    }
    expect(used.size).toBeGreaterThan(0);
    expect([...used].filter(name => !showcase.has(name))).toEqual([]);
  });
});
