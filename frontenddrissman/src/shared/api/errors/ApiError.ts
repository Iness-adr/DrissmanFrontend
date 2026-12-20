import type { Slot, SlotConflict } from "../generated";
import type { BusinessErrorCode } from "../generated/error-codes.gen";
import { ERROR_MESSAGES } from "./messages";

export type ApiErrorKind =
  | "invalid"
  | "unauthorized"
  | "forbidden"
  | "not-found"
  | "conflict"
  | "stale"
  | "rule"
  | "upstream"
  | "network"
  | "unknown";

const KIND_BY_STATUS: Record<number, ApiErrorKind> = {
  400: "invalid",
  401: "unauthorized",
  403: "forbidden",
  404: "not-found",
  409: "conflict",
  412: "stale",
  422: "rule",
  502: "upstream",
  503: "upstream",
  504: "upstream"
};

const GENERIC = "Une erreur est survenue. Veuillez réessayer.";

const KIND_MESSAGES: Record<ApiErrorKind, string> = {
  invalid: "La demande est invalide. Vérifiez les informations saisies.",
  unauthorized: "Votre session a expiré. Reconnectez-vous.",
  forbidden: "Vous n’avez pas le droit d’effectuer cette action.",
  "not-found": "Élément introuvable.",
  conflict: GENERIC,
  stale: "Ces informations ont changé entre-temps. Rechargez-les puis recommencez.",
  rule: GENERIC,
  upstream: "Un service est momentanément indisponible. Réessayez dans un instant.",
  network: "Connexion impossible. Vérifiez votre réseau.",
  unknown: GENERIC
};

/**
 * Toute erreur d'appel à l'API. `message` est toujours un texte français affichable : les champs
 * `title` et `detail` de la réponse ne sont pas repris.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;
  readonly kind: ApiErrorKind;
  /** Message du serveur par champ, à afficher sous le champ. */
  readonly fieldErrors: Readonly<Record<string, string>>;
  readonly conflicts: readonly SlotConflict[];
  readonly alternatives: readonly Slot[];

  constructor(status: number, problem: Record<string, unknown> = {}) {
    const code = typeof problem.code === "string" ? problem.code : undefined;
    const kind = status === 0 ? "network" : (KIND_BY_STATUS[status] ?? "unknown");
    const known = code !== undefined && Object.hasOwn(ERROR_MESSAGES, code);
    super(known ? ERROR_MESSAGES[code as BusinessErrorCode] : KIND_MESSAGES[kind]);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.kind = kind;

    const fieldErrors: Record<string, string> = {};
    for (const item of asArray<{ field?: unknown; message?: unknown }>(problem.errors)) {
      if (typeof item?.field === "string" && typeof item.message === "string") fieldErrors[item.field] ??= item.message;
    }
    this.fieldErrors = fieldErrors;
    this.conflicts = asArray<SlotConflict>(problem.conflicts);
    this.alternatives = asArray<Slot>(problem.alternatives);
  }
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

/**
 * Vrai si l'échec peut être relancé avec la MÊME clé d'idempotence (le serveur n'a peut-être pas reçu
 * la demande). Une réponse définitive du serveur (refus, conflit…) impose une nouvelle clé.
 */
export function isTransient(error: unknown): boolean {
  return !(error instanceof ApiError) || error.kind === "network" || error.kind === "upstream";
}

/** Construit une ApiError depuis un corps de réponse quelconque (problem+json, HTML, texte, vide). */
export function toApiError(body: unknown, status: number): ApiError {
  if (body instanceof ApiError) return body;
  const problem = typeof body === "object" && body !== null && !(body instanceof Error) ? (body as Record<string, unknown>) : {};
  return new ApiError(status, problem);
}
