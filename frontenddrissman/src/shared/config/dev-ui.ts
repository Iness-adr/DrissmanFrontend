/**
 * La page /dev/ui (galerie des composants) n'existe qu'en développement.
 * En production elle répond 404, sauf si ENABLE_DEV_UI=true (utilisé uniquement par les tests e2e en CI).
 * Lit process.env directement : cette garde ne doit pas dépendre des autres variables d'environnement.
 */
export function isDevUiEnabled(env: Record<string, string | undefined> = process.env): boolean {
  if (env.ENABLE_DEV_UI === "true") return true;
  return env.NODE_ENV !== "production";
}
