// getQuote – ELV-002. Lecture réservée au serveur.
import { ApiError, getQuote } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

/** `null` si le devis n'existe pas ou n'appartient pas à l'élève connecté. */
export async function getQuoteOrNull(quoteId: string) {
  try {
    return (await getQuote({ path: { quoteId }, headers: await getAuthHeaders() })).data;
  } catch (error) {
    if (error instanceof ApiError && (error.kind === "not-found" || error.kind === "invalid" || error.kind === "forbidden")) return null;
    throw error;
  }
}
