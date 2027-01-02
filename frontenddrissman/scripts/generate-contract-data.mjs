// Complète la génération : codes d'erreur métier et données de l'API simulée, tirés du contrat.
// Lancé après openapi-ts ; mêmes variables OPENAPI_INPUT / OPENAPI_OUTPUT.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

const input = process.env.OPENAPI_INPUT ?? "docs/api/drissman-openapi.maquette.yaml";
const output = process.env.OPENAPI_OUTPUT ?? "src/shared/api/generated";
const contract = parse(readFileSync(input, "utf8"), { maxAliasCount: -1 });
const HEADER = "// Fichier généré depuis le contrat d'API (`npm run generate:api`) : ne pas éditer.\n";

// --- Codes d'erreur : listés dans les descriptions (« Codes : `A`, `B`. ») -------------------------
const codes = new Set();
(function walk(node) {
  if (!node || typeof node !== "object") return;
  if (typeof node.description === "string") {
    const list = node.description.split(/Codes\s*:/)[1];
    for (const match of list?.matchAll(/`([A-Z][A-Z0-9_]+)`/g) ?? []) codes.add(match[1]);
  }
  Object.values(node).forEach(walk);
})(contract);

writeFileSync(
  join(output, "error-codes.gen.ts"),
  `${HEADER}export const BUSINESS_ERROR_CODES = ${JSON.stringify([...codes].sort(), null, 2)} as const;\n\n` +
    "export type BusinessErrorCode = (typeof BUSINESS_ERROR_CODES)[number];\n"
);

// --- Données simulées : un exemple synthétique par opération MVP ------------------------------------
const resolve = schema => {
  let current = schema;
  while (current?.$ref) current = current.$ref.slice(2).split("/").reduce((node, key) => node[key], contract);
  return current;
};

function sample(rawSchema, name = "", depth = 0) {
  const schema = resolve(rawSchema) ?? {};
  if (schema.const !== undefined) return schema.const;
  if (schema.enum) return schema.enum[0];
  if (schema.allOf?.length === 1) return sample(schema.allOf[0], name, depth);
  if (schema.allOf) return Object.assign({}, ...schema.allOf.map(part => sample(part, name, depth)));
  if (schema.oneOf || schema.anyOf) return sample((schema.oneOf ?? schema.anyOf)[0], name, depth);
  const type = Array.isArray(schema.type) ? schema.type.find(value => value !== "null") : schema.type;
  if (type === "object" || schema.properties) {
    const required = new Set(schema.required ?? []);
    return Object.fromEntries(
      Object.entries(schema.properties ?? {})
        // Au-delà de quelques niveaux, seuls les champs obligatoires (évite les cycles).
        .filter(([key]) => depth < 4 || required.has(key))
        .map(([key, value]) => [key, sample(value, key, depth + 1)])
    );
  }
  if (type === "array") return depth < 6 ? [sample(schema.items, name, depth + 1)] : [];
  if (type === "boolean") return true;
  if (type === "integer" || type === "number") {
    if (name === "amount") return 25000;
    if (name === "page") return 0;
    if (name === "size") return 20;
    return schema.minimum ?? 1;
  }
  switch (schema.format) {
    case "uuid":
      return "00000000-0000-4000-8000-000000000001";
    case "date-time":
      return /^(ends|to$|validUntil|expires)/i.test(name) ? "2027-01-15T09:00:00Z" : "2027-01-15T08:00:00Z";
    case "date":
      return "2027-01-15";
    case "email":
      return "personne@exemple.cm";
    case "uri":
      return "https://exemple.cm/ressource";
    default:
      return "Exemple";
  }
}

const mocks = [];
for (const [path, item] of Object.entries(contract.paths)) {
  for (const [method, operation] of Object.entries(item)) {
    if (operation?.["x-phase"] !== "MVP" || operation.tags?.includes("Intégrations")) continue;
    const [status, response] = Object.entries(operation.responses).find(([key]) => key.startsWith("2"));
    const [contentType, media] = Object.entries(resolve(response).content ?? {})[0] ?? [];
    mocks.push({
      operationId: operation.operationId,
      method,
      path,
      status: Number(status),
      contentType: contentType ?? null,
      body: contentType === "application/json" ? sample(media.schema) : null,
      etag: Boolean(resolve(response).headers?.ETag)
    });
  }
}

const typeName = id => `${id[0].toUpperCase()}${id.slice(1)}Response`;
const typed = mocks.filter(mock => mock.body !== null);
const entries = mocks.map(mock => {
  const body = JSON.stringify(mock.body);
  const checked = mock.body === null ? body : `${body} satisfies ${typeName(mock.operationId)}`;
  return `  { operationId: "${mock.operationId}", method: "${mock.method}", path: "${mock.path}", status: ${mock.status}, ` +
    `contentType: ${JSON.stringify(mock.contentType)}, etag: ${mock.etag}, body: ${checked} }`;
});

writeFileSync(
  join(output, "mocks.gen.ts"),
  `${HEADER}import type {\n${typed.map(mock => `  ${typeName(mock.operationId)}`).join(",\n")}\n} from "./types.gen";\n\n` +
    `export const CONTRACT_MOCKS = [\n${entries.join(",\n")}\n] as const;\n`
);
writeFileSync(join(output, "README.md"), "Code généré depuis le contrat d'API : ne jamais éditer à la main, régénérer à la place (`npm run generate:api`).\n");
console.log(`generate-contract-data : ${codes.size} codes d'erreur, ${mocks.length} opérations simulées.`);
