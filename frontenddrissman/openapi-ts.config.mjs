// Génération des types et clients depuis le contrat d'API (`npm run generate:api`).
// OPENAPI_INPUT et OPENAPI_OUTPUT servent à check-generated.mjs (régénération dans un dossier temporaire).
const config = {
  input: process.env.OPENAPI_INPUT ?? "docs/api/drissman-openapi.maquette.yaml",
  output: { path: process.env.OPENAPI_OUTPUT ?? "src/shared/api/generated" },
  // Le frontend n'appelle jamais les intégrations (CLAUDE.md §4).
  parser: { filters: { tags: { exclude: ["Intégrations"] } } },
  plugins: [{ name: "@hey-api/client-fetch", throwOnError: true }, "@hey-api/typescript", "@hey-api/sdk"],
  logs: { file: false }
};

export default config;
