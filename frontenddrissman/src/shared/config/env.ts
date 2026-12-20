import { z } from "zod";

/**
 * Variables d'environnement, lues et validées avec Zod. La lecture est paresseuse (au premier appel,
 * jamais à l'import) pour ne pas casser `next build` quand les variables ne sont pas définies.
 * Les messages d'erreur citent le nom de la variable et la règle violée, jamais sa valeur.
 */

const requiredText = z.string().trim().min(1, "valeur obligatoire");

/** Variables exposées au navigateur (préfixe NEXT_PUBLIC_, donc publiques : jamais de secret ici). */
export const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_NAME: requiredText,
  /** Base du BFF Kernel : chemin relatif (« /api/kernel ») ou URL absolue. */
  NEXT_PUBLIC_API_URL: requiredText,
  NEXT_PUBLIC_KERNEL_TENANT_ID: z.guid("UUID attendu (format 8-4-4-4-12)"),
  NEXT_PUBLIC_KERNEL_CLIENT_ID: requiredText
});

/** Variables réservées au serveur Next.js (BFF). Ne jamais les préfixer par NEXT_PUBLIC_. */
export const serverEnvSchema = z.object({
  /** Hôte du backend Drissman, sans « /api/v1 » : les chemins du contrat le contiennent déjà. */
  DRISSMAN_API_URL: z.url("URL absolue attendue (ex. http://localhost:8080)").transform(url => url.replace(/\/+$/, "")),
  KERNEL_BASE_URL: z.url("URL absolue attendue"),
  KERNEL_CLIENT_ID: requiredText,
  /** Vide tant que le Kernel est désactivé (`.yowyob/project.yaml`, kernel.enabled: false). */
  KERNEL_API_KEY: z.string().default(""),
  KERNEL_TENANT_ID: z.guid("UUID attendu (format 8-4-4-4-12)"),
  /** « true » rend /dev/ui accessible en production ; réservé aux tests e2e (voir dev-ui.ts). */
  ENABLE_DEV_UI: z.enum(["true", "false", ""]).optional(),
  /** Fournisseur de connexion. Seul « fake » (faux Kernel de développement) existe : voir DECISIONS.md. */
  AUTH_PROVIDER: z.enum(["fake", ""]).optional(),
  /** Adresse du faux Kernel (`npm run fake-kernel`). */
  FAKE_KERNEL_URL: z.url("URL absolue attendue").optional(),
  /** Adresse publique de ce frontend : sert à bâtir les redirections, jamais l'en-tête Host. */
  APP_BASE_URL: z.url("URL absolue attendue").optional(),
  /** Préfixes de chemins Kernel atteignables, séparés par des virgules. */
  KERNEL_ALLOWED_PATH_PREFIXES: z
    .string()
    .default("api/")
    .transform(value =>
      value
        .split(",")
        .map(prefix => prefix.trim())
        .filter(Boolean)
    )
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

export class EnvError extends Error {
  constructor(scope: "publiques" | "serveur", issues: readonly z.core.$ZodIssue[]) {
    const details = issues.map(issue => `${issue.path.join(".") || "(env)"} : ${issue.message}`).join("; ");
    super(`Variables d'environnement ${scope} invalides — ${details}`);
    this.name = "EnvError";
  }
}

function parse<T extends z.ZodType>(scope: "publiques" | "serveur", schema: T, source: Record<string, string | undefined>): z.output<T> {
  const result = schema.safeParse(source);
  if (!result.success) throw new EnvError(scope, result.error.issues);
  return result.data;
}

/** Variables publiques. Chaque `process.env.NEXT_PUBLIC_*` est écrit en toutes lettres : Next ne les remplace que sous cette forme. */
export function getPublicEnv(): PublicEnv {
  return parse("publiques", publicEnvSchema, {
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_KERNEL_TENANT_ID: process.env.NEXT_PUBLIC_KERNEL_TENANT_ID,
    NEXT_PUBLIC_KERNEL_CLIENT_ID: process.env.NEXT_PUBLIC_KERNEL_CLIENT_ID
  });
}

/** Variables serveur. Refuse de s'exécuter dans le navigateur. */
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() ne peut être appelée que côté serveur.");
  }
  return parse("serveur", serverEnvSchema, process.env);
}
