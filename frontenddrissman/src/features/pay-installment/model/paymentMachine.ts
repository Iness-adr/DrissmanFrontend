import type { ApiError, Payment } from "@/shared/api";

/**
 * Machine d'états du paiement d'une échéance (fonction pure, sans effet de bord).
 *
 * Règle d'or (CLAUDE.md §4) : un paiement n'ouvre aucun droit tant que `GET /payments/{id}` n'a pas
 * renvoyé SUCCEEDED. La réponse du POST (201) et le retour du navigateur après la page de la banque
 * ne prouvent rien : ils mènent toujours à « pending ».
 */
export type PaymentState =
  | { phase: "idle" }
  | { phase: "submitting" }
  /** Demande acceptée, résultat inconnu : on interroge le serveur. */
  | { phase: "pending"; paymentId: string; redirectUrl?: string; startedAt: number }
  | { phase: "succeeded"; paymentId: string }
  | { phase: "failed"; paymentId: string; reason?: string }
  | { phase: "refunded"; paymentId: string }
  /** Trop long sans réponse définitive : on ne conclut rien, on propose de vérifier à nouveau. */
  | { phase: "unconfirmed"; paymentId: string; redirectUrl?: string }
  /** La création du paiement a échoué (aucun paiement n'existe, ou on l'ignore). */
  | { phase: "error"; error: ApiError };

export type PaymentEvent =
  | { type: "submit" }
  | { type: "created"; payment: Payment; now: number }
  | { type: "createFailed"; error: ApiError }
  /** Reprise : la page a trouvé un paiement déjà créé (rechargement, retour arrière, autre onglet). */
  | { type: "resume"; payment: Payment; now: number }
  | { type: "polled"; payment: Payment; now: number }
  /** Échec réseau ou 5xx pendant l'interrogation : sans effet sur l'état, on continue. */
  | { type: "pollFailed"; now: number }
  /** Nouvelle tentative volontaire après un échec ou une erreur. */
  | { type: "retry" }
  /** « Vérifier à nouveau » après un délai dépassé. */
  | { type: "recheck"; now: number };

/** Au-delà, on cesse d'attendre en silence (le paiement peut encore aboutir : le serveur reste juge). */
export const PENDING_TIMEOUT_MS = 5 * 60 * 1000;
const FIRST_DELAY_MS = 2000;
const MAX_DELAY_MS = 10_000;

/** Délai avant la prochaine interrogation : 2 s, puis croissant jusqu'à 10 s. */
export function nextPollDelay(attempt: number): number {
  return Math.min(MAX_DELAY_MS, Math.round(FIRST_DELAY_MS * 1.5 ** Math.max(0, attempt)));
}

/** Vrai si un nouvel envoi est permis. Pendant « submitting » et « pending », un second clic ne fait rien. */
export function canSubmit(state: PaymentState): boolean {
  return state.phase === "idle" || state.phase === "error";
}

/** Vrai tant que le résultat est attendu (interrogation en cours). */
export function isWaiting(state: PaymentState): state is Extract<PaymentState, { phase: "pending" }> {
  return state.phase === "pending";
}

function fromPayment(payment: Payment, startedAt: number): PaymentState {
  switch (payment.status) {
    case "SUCCEEDED":
      return { phase: "succeeded", paymentId: payment.id };
    case "FAILED":
      return { phase: "failed", paymentId: payment.id, ...(payment.failureReason ? { reason: payment.failureReason } : {}) };
    case "REFUNDED":
      return { phase: "refunded", paymentId: payment.id };
    case "PENDING":
      return { phase: "pending", paymentId: payment.id, startedAt, ...(payment.redirectUrl ? { redirectUrl: payment.redirectUrl } : {}) };
  }
}

export const INITIAL_PAYMENT_STATE: PaymentState = { phase: "idle" };

export function paymentReducer(state: PaymentState, event: PaymentEvent): PaymentState {
  switch (event.type) {
    case "submit":
      return canSubmit(state) ? { phase: "submitting" } : state;

    case "created":
      if (state.phase !== "submitting") return state;
      // Même un 201 « SUCCEEDED » n'est pas cru : seule la relecture GET fait foi.
      return { phase: "pending", paymentId: event.payment.id, startedAt: event.now, ...(event.payment.redirectUrl ? { redirectUrl: event.payment.redirectUrl } : {}) };

    case "createFailed":
      return state.phase === "submitting" ? { phase: "error", error: event.error } : state;

    case "resume":
      if (state.phase !== "idle") return state;
      // À la reprise, un « SUCCEEDED » vient d'une lecture GET : il fait foi.
      return fromPayment(event.payment, event.now);

    case "polled":
      if (state.phase !== "pending" || state.paymentId !== event.payment.id) return state;
      if (event.payment.status === "PENDING") {
        if (event.now - state.startedAt >= PENDING_TIMEOUT_MS) {
          return { phase: "unconfirmed", paymentId: state.paymentId, ...(state.redirectUrl ? { redirectUrl: state.redirectUrl } : {}) };
        }
        return state;
      }
      return fromPayment(event.payment, state.startedAt);

    case "pollFailed":
      if (state.phase === "pending" && event.now - state.startedAt >= PENDING_TIMEOUT_MS) {
        return { phase: "unconfirmed", paymentId: state.paymentId, ...(state.redirectUrl ? { redirectUrl: state.redirectUrl } : {}) };
      }
      return state;

    case "recheck":
      return state.phase === "unconfirmed" ? { phase: "pending", paymentId: state.paymentId, startedAt: event.now, ...(state.redirectUrl ? { redirectUrl: state.redirectUrl } : {}) } : state;

    case "retry":
      return state.phase === "failed" || state.phase === "refunded" || state.phase === "error" ? INITIAL_PAYMENT_STATE : state;
  }
}
