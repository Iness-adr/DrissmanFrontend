import { serverEnvSchema } from "@/shared/config";
import { toApiError } from "../errors";
import { client } from "../generated/client.gen";

/** Chemin du relais Next.js (BFF) : le navigateur ne parle jamais au backend directement. */
export const BFF_BASE_PATH = "/api/bff";

/** Côté serveur (pages publiques rendues par Next), l'appel part directement vers le backend. */
function baseUrl(): string {
  if (typeof window !== "undefined") return `${window.location.origin}${BFF_BASE_PATH}`;
  const parsed = serverEnvSchema.shape.DRISSMAN_API_URL.safeParse(process.env.DRISSMAN_API_URL);
  return parsed.success ? parsed.data : "";
}

let configured = false;

/**
 * Configure le client généré : adresse, et conversion de tout échec en ApiError. Une annulation
 * (AbortSignal) reste une annulation. Rien n'est journalisé.
 */
export function configureApiClient(): void {
  if (configured) return;
  configured = true;
  client.setConfig({ baseUrl: baseUrl(), throwOnError: true });
  client.interceptors.error.use((error, response, request) => {
    if (request?.signal.aborted) return error;
    return toApiError(error, response?.status ?? 0);
  });
}
