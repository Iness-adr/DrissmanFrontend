import { z } from "zod";
import type { AuthProvider } from "./provider";

const tokenSchema = z.object({ accessToken: z.string().min(1), expiresInSeconds: z.number().int().positive() });

/** Dialogue avec `scripts/fake-kernel.mjs`. Ce protocole est inventé pour le développement. */
export function createFakeProvider(baseUrl: string): AuthProvider {
  const url = (path: string, query: Record<string, string>) => {
    const target = new URL(path, baseUrl);
    target.search = new URLSearchParams(query).toString();
    return target.toString();
  };
  return {
    authorizationUrl: ({ redirectUri, state, codeChallenge }) =>
      url("/authorize", { redirect_uri: redirectUri, state, code_challenge: codeChallenge }),
    async exchangeCode(input) {
      const response = await fetch(new URL("/token", baseUrl), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000)
      });
      if (!response.ok) throw new Error("Échange du code refusé.");
      return tokenSchema.parse(await response.json());
    },
    logoutUrl: returnTo => url("/logout", { return_to: returnTo })
  };
}
