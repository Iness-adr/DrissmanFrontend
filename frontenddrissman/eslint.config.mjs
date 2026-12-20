// Configuration ESLint (flat config). Les frontières FSD de CLAUDE.md §3 y sont vérifiées.
// Aucune désactivation en ligne n'est acceptée (linterOptions.noInlineConfig) : un import
// interdit doit faire échouer le lint, jamais être contourné par un commentaire.
import boundaries from "eslint-plugin-boundaries";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

/** Couches FSD au-dessus de `shared`, de la plus haute à la plus basse. */
const SLICED_LAYERS = ["views", "widgets", "features", "entities"];

/**
 * Pour chaque couche, les couches dont elle a le droit d'importer.
 * `kernel` est le dossier du modèle Yowyob (src/kernel) : il se comporte comme du code partagé.
 * Une couche n'apparaît pas dans sa propre liste : l'import entre deux tranches de la même couche
 * (par exemple feature -> feature) est donc interdit.
 */
const ALLOWED_TARGETS = {
  app: ["app", "views", "widgets", "features", "entities", "shared", "kernel"],
  views: ["widgets", "features", "entities", "shared", "kernel"],
  widgets: ["features", "entities", "shared", "kernel"],
  features: ["entities", "shared", "kernel"],
  entities: ["shared", "kernel"],
  shared: ["shared"],
  kernel: []
};

const dependencyPolicies = Object.entries(ALLOWED_TARGETS).map(([layer, targets]) => ({
  from: { element: { type: layer } },
  allow: { to: { element: { type: targets } } },
  message: `Import interdit : la couche « ${layer} » ne peut importer que depuis ${
    targets.length > 0 ? targets.join(", ") : "elle-même"
  }.`
}));

const eslintConfig = [
  {
    // Code généré (jamais édité à la main, vérifié par scripts/check-generated.mjs), build et dépendances.
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "next-env.d.ts",
      "src/shared/api/generated/**"
    ]
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: "error"
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": ["error", { "ts-ignore": true, "ts-nocheck": true, "ts-expect-error": true }]
    }
  },
  {
    files: ["app/**/*.{ts,tsx}", "src/**/*.{ts,tsx}", "proxy.ts"],
    plugins: { boundaries },
    settings: {
      // La règle entry-point est dépréciée en v7 mais reste la plus lisible pour « index.ts uniquement » ;
      // la version du plugin est figée. Migration vers « dependencies » : voir docs/DECISIONS.md.
      "boundaries/legacy-warnings": false,
      "boundaries/elements": [
        // Les fichiers de route Next (dossier app/ à la racine) et proxy.ts forment la couche « app ».
        { type: "app", pattern: ["app/**", "proxy.ts"], mode: "file" },
        // Une tranche = un dossier src/<couche>/<tranche>.
        ...SLICED_LAYERS.map(layer => ({ type: layer, pattern: `src/${layer}/*`, capture: ["slice"] })),
        // shared est découpé en segments : src/shared/<segment>.
        { type: "shared", pattern: "src/shared/*", capture: ["segment"] },
        // Dossier du modèle Yowyob (BFF Kernel), conservé tel quel (CLAUDE.md §2bis).
        { type: "kernel", pattern: "src/kernel" }
      ]
    },
    rules: {
      "boundaries/dependencies": ["error", { default: "disallow", policies: dependencyPolicies }],
      // Seul l'index de la tranche est importable de l'extérieur (et `server.ts`, qui regroupe le code
      // réservé au serveur : lectures avec le jeton, `next/headers`). Un composant client n'importe jamais `server.ts`.
      // Seul l'index de la tranche est importable de l'extérieur. `kernel` n'a pas d'index : le modèle
      // impose ses chemins (app/api/kernel importe @/kernel/server/kernelProxy).
      "boundaries/entry-point": [
        "error",
        {
          default: "disallow",
          policies: [
            { target: { element: { type: SLICED_LAYERS } }, allow: ["index.{ts,tsx}", "server.ts"] },
            { target: { element: { type: "shared" } }, allow: ["index.{ts,tsx}"] },
            { target: { element: { type: ["kernel", "app"] } }, allow: ["**"] }
          ],
          message: "Importer cette tranche par son index.ts uniquement."
        }
      ]
    }
  }
];

export default eslintConfig;
