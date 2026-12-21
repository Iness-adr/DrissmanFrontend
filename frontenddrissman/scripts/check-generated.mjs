// Vérifie que src/shared/api/generated n'a pas été modifié à la main (CLAUDE.md §4) et qu'il correspond
// au contrat : le code est régénéré dans un dossier temporaire puis comparé.
// L'empreinte attendue est dans src/shared/api/.generated.lock ; seule la génération depuis le
// contrat la met à jour (`node scripts/check-generated.mjs --update`).
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const GENERATED_DIR = "src/shared/api/generated";
const LOCK_FILE = "src/shared/api/.generated.lock";

function listFiles(dir) {
  return readdirSync(dir)
    .flatMap(name => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? listFiles(path) : [path];
    })
    .sort();
}

function computeDigest(dir) {
  const hash = createHash("sha256");
  for (const file of listFiles(dir)) {
    hash.update(relative(dir, file).split(sep).join("/"));
    hash.update("\0");
    // Fins de ligne normalisées : le résultat ne dépend pas du système.
    hash.update(readFileSync(file, "utf8").replace(/\r\n/g, "\n"));
    hash.update("\0");
  }
  return hash.digest("hex");
}

if (!existsSync(GENERATED_DIR)) {
  console.log(`check-generated : ${GENERATED_DIR} absent, rien à vérifier.`);
  process.exit(0);
}

const digest = computeDigest(GENERATED_DIR);

if (process.argv.includes("--update")) {
  writeFileSync(LOCK_FILE, `${digest}\n`);
  console.log(`check-generated : empreinte mise à jour (${digest.slice(0, 12)}…).`);
  process.exit(0);
}

const expected = existsSync(LOCK_FILE) ? readFileSync(LOCK_FILE, "utf8").trim() : null;
if (expected !== digest) {
  console.error(
    `check-generated : ${GENERATED_DIR} ne correspond pas à ${LOCK_FILE}.\n` +
      "Ce dossier est généré : ne pas l'éditer à la main. Régénérer depuis docs/api/drissman-openapi.maquette.yaml."
  );
  process.exit(1);
}
// Même profondeur que le dossier réel pour que la génération soit identique.
const tempDir = "node_modules/.cache/api-check";
rmSync(tempDir, { recursive: true, force: true });
execSync("openapi-ts && node scripts/generate-contract-data.mjs", {
  env: { ...process.env, OPENAPI_OUTPUT: tempDir },
  stdio: ["ignore", "ignore", "inherit"]
});
const fresh = computeDigest(tempDir);
rmSync(tempDir, { recursive: true, force: true });
if (fresh !== digest) {
  console.error(`check-generated : ${GENERATED_DIR} ne correspond plus au contrat. Lancer « npm run generate:api ».`);
  process.exit(1);
}
console.log("check-generated : OK.");
