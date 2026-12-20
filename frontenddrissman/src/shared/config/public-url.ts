import { serverEnvSchema } from "./env";

/** Adresse publique du frontend (`APP_BASE_URL`), ou undefined si elle n'est pas configurée. Serveur seulement. */
export function getSiteUrl(): string | undefined {
  const parsed = serverEnvSchema.shape.APP_BASE_URL.safeParse(process.env.APP_BASE_URL);
  return parsed.success ? parsed.data?.replace(/\/+$/, "") : undefined;
}
