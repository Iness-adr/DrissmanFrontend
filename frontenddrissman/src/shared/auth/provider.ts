import { serverEnvSchema } from "@/shared/config";
import { createFakeProvider } from "./fakeProvider";

/**
 * Ce que le frontend attend du Kernel. Hypothèse à confirmer (docs/DECISIONS.md) : redirection,
 * retour avec un code, échange du code côté serveur, `state` et PKCE. Aucun rafraîchissement.
 */
export type AuthProvider = {
  authorizationUrl(input: { redirectUri: string; state: string; codeChallenge: string }): string;
  exchangeCode(input: { code: string; redirectUri: string; codeVerifier: string }): Promise<{ accessToken: string; expiresInSeconds: number }>;
  logoutUrl(returnTo: string): string | null;
};

const authEnvSchema = serverEnvSchema.pick({ AUTH_PROVIDER: true, FAKE_KERNEL_URL: true, APP_BASE_URL: true });

/** `null` tant que la connexion n'est pas configurée. */
export function getAuthSetup(): { provider: AuthProvider; appBaseUrl: string } | null {
  const env = authEnvSchema.safeParse(process.env);
  if (!env.success) return null;
  const { AUTH_PROVIDER, FAKE_KERNEL_URL, APP_BASE_URL } = env.data;
  if (AUTH_PROVIDER !== "fake" || !FAKE_KERNEL_URL || !APP_BASE_URL) return null;
  // Le faux Kernel connecte n'importe qui : en production il faut le demander explicitement (tests e2e).
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_FAKE_AUTH !== "true") return null;
  return { provider: createFakeProvider(FAKE_KERNEL_URL), appBaseUrl: APP_BASE_URL };
}
