// Vérifie que src/shared/api/generated n'a pas été modifié à la main (CLAUDE.md §4).
// L'empreinte attendue est dans src/shared/api/.generated.lock ; seule la génération depuis le
// contrat la met à jour (`node scripts/check-generated.mjs --update`).
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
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

function computeDigest() {
  const hash = createHash("sha256");
  for (const file of listFiles(GENERATED_DIR)) {
    hash.update(relative(GENERATED_DIR, file).split(sep).join("/"));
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

const digest = computeDigest();

if (process.argv.includes("--update")) {
  writeFileSync(LOCK_FILE, `${digest}\n`);
  console.log(`check-generated : empreinte mise à jour (${digest.slice(0, 12)}…).`);
  process.exit(0);
}

const expected = existsSync(LOCK_FILE) ? readFileSync(LOCK_FILE, "utf8").trim() : null;
if (expected !== digest) {
  console.error(
    `check-generated : ${GENERATED_DIR} ne correspond pas à ${LOCK_FILE}.\n` +
      "Ce dossier est généré : ne pas l'éditer à la main. Régénérer depuis docs/api/drissman-openapi.yaml."
  );
  process.exit(1);
}
console.log("check-generated : OK.");
