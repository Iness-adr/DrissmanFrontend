// Point d'entrée unique de l'API Drissman : le client est configuré avant tout appel.
import { configureApiClient } from "./http";

configureApiClient();

export * from "./generated";
export { BUSINESS_ERROR_CODES } from "./generated/error-codes.gen";
export type { BusinessErrorCode } from "./generated/error-codes.gen";
export { actionFor, ApiError, isTransient, toApiError } from "./errors";
export type { ApiErrorKind, ErrorAction, ErrorContext } from "./errors";
export { BFF_BASE_PATH, idempotencyHeaders, ifMatchHeaders, withEtag } from "./http";
export { useIntentMutation } from "./useIntentMutation";
