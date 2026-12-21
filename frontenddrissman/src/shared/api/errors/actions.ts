import type { ApiError } from "./ApiError";

/** Action proposée à côté du message : un lien, ou « actualiser » / « réessayer » (rappel de l'appelant). */
export type ErrorAction = { label: string; href: string } | { label: string; callback: "retry" };

export type ErrorContext = { offerId?: string; siteId?: string; loginNext?: string; enrollmentsHref?: string };

/** Que proposer à l'utilisateur pour ce code d'erreur ? `null` : rien de plus que le message. */
export function actionFor(error: ApiError, context: ErrorContext = {}): ErrorAction | null {
  switch (error.code) {
    case "QUOTE_EXPIRED":
      return context.offerId ? { label: "Demander un nouveau devis", href: `/souscrire/${context.offerId}` } : null;
    case "OFFER_NOT_AVAILABLE":
      return context.siteId ? { label: "Voir les autres offres de l’auto-école", href: `/sites/${context.siteId}` } : { label: "Chercher une offre", href: "/sites" };
    case "INSTALLMENT_ALREADY_PAID":
    case "INVALID_STATUS_TRANSITION":
    case "JUSTIFICATION_NOT_SUBMITTED":
      return { label: "Actualiser", callback: "retry" };
    case "ACTIVE_ENROLLMENT_EXISTS":
      return context.enrollmentsHref ? { label: "Voir les inscriptions", href: context.enrollmentsHref } : { label: "Voir mes inscriptions", href: "/eleve/inscriptions" };
    case "DOCUMENTS_NOT_ALL_VALID":
    case "CONSENT_MISSING":
      return { label: "Voir les pièces", href: "#pieces" };
  }
  switch (error.kind) {
    case "unauthorized":
      return { label: "Me reconnecter", href: `/login?next=${encodeURIComponent(context.loginNext ?? "/espace")}` };
    case "network":
    case "upstream":
    case "stale":
      return { label: "Réessayer", callback: "retry" };
    default:
      return null;
  }
}
