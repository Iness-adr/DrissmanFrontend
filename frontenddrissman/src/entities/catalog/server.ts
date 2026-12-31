// listSiteOffers – GER-001 ; getOffer, listOfferVersions – GER-002 ; listDocumentRequirements – SEC-002.
// Catalogue vu par le gérant et par l'administration.
import { getOffer, listDocumentRequirements, listOfferVersions, listSiteOffers, withEtag, type OfferStatus } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";
import { documentsInForce, upcomingRequirements } from "./model/requirements";

/** Pièces de base par permis : celles qui s'appliquent aujourd'hui, et les listes déjà publiées pour plus tard. */
export async function getBaseDocuments() {
  const requirements = (await listDocumentRequirements({ headers: await getAuthHeaders() })).data;
  const now = Date.now();
  return { current: documentsInForce(requirements, now), upcoming: upcomingRequirements(requirements, now) };
}

export async function getSiteOffers(siteId: string, status: OfferStatus | undefined, page: number, size: number) {
  return (await listSiteOffers({ path: { siteId }, query: { page, size, ...(status ? { status } : {}) }, headers: await getAuthHeaders() })).data;
}

/** L'ETag sert à `If-Match` lors de la modification du brouillon. */
export async function getOfferWithEtag(offerId: string) {
  return withEtag(getOffer({ path: { offerId }, headers: await getAuthHeaders() }));
}

export async function getOfferVersions(offerId: string) {
  return (await listOfferVersions({ path: { offerId }, query: { page: 0, size: 20, sort: "-versionNumber" }, headers: await getAuthHeaders() })).data.items;
}
