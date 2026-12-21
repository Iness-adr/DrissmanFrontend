// listPublicSiteOffers – VIS-004 ; getPublicOffer – VIS-005 ; compareOffers – VIS-006. Appels publics.
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { ApiError, compareOffers, getPublicOffer, listPublicOffers, listPublicSiteOffers, type ListPublicOffersData, type PublicOffer } from "@/shared/api";

export async function getSiteOffers(siteId: string, page: number) {
  return (await listPublicSiteOffers({ path: { siteId }, query: { page, size: 12 } })).data;
}

export const getOfferOr404 = cache(async (offerId: string) => {
  if (!z.guid().safeParse(offerId).success) notFound();
  try {
    return (await getPublicOffer({ path: { offerId } })).data;
  } catch (error) {
    if (error instanceof ApiError && (error.kind === "not-found" || error.kind === "invalid")) notFound();
    throw error;
  }
});

/** Offre pour un récapitulatif : `null` si elle ne peut plus être lue (retirée, service indisponible). */
export async function getOfferOrNull(offerId: string) {
  try {
    return (await getPublicOffer({ path: { offerId } })).data;
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

/** `null` si l'une des offres demandées n'existe plus ou n'est plus publiée. */
export async function getComparison(offerIds: string[]): Promise<PublicOffer[] | null> {
  if (offerIds.length === 0) return [];
  try {
    return (await compareOffers({ query: { offerIds } })).data;
  } catch (error) {
    if (error instanceof ApiError && (error.kind === "not-found" || error.kind === "invalid")) return null;
    throw error;
  }
}

export type OfferQuery = NonNullable<ListPublicOffersData["query"]>;

/** Offres publiées de toutes les auto-écoles (onglet « Offres »). */
export async function findOffers(query: OfferQuery) {
  // maquette-only : absent du contrat officiel
  return (await listPublicOffers({ query })).data;
}
