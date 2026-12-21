// searchSites – VIS-001/VIS-002 ; getPublicSite – VIS-003 ; listPublicOrganizationSites – VIS-003 ;
// listLicenceCategories – VIS-002. Appels publics, faits par le serveur Next.
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import {
  ApiError,
  getPublicSite,
  listLicenceCategories,
  listPublicLocations,
  listPublicOrganizationSites,
  listSiteReviews,
  searchSites,
  type SearchSitesData
} from "@/shared/api";

export type SiteQuery = NonNullable<SearchSitesData["query"]>;

/**
 * Recherche de sites. Si le service cartographique est indisponible, la position est abandonnée et la
 * recherche par ville et quartier reste servie (`mapUnavailable`).
 */
export async function findSites(query: SiteQuery) {
  try {
    return { page: (await searchSites({ query })).data, mapUnavailable: false };
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== "MAP_SERVICE_UNAVAILABLE") throw error;
    const textOnly: SiteQuery = { ...query };
    delete textOnly.latitude;
    delete textOnly.longitude;
    delete textOnly.radiusMeters;
    return { page: (await searchSites({ query: textOnly })).data, mapUnavailable: true };
  }
}

/** Fiche publique ; identifiant inconnu ou mal formé : page 404. Lue une fois par rendu. */
export const getSiteOr404 = cache(async (siteId: string) => {
  if (!z.guid().safeParse(siteId).success) notFound();
  try {
    return (await getPublicSite({ path: { siteId } })).data;
  } catch (error) {
    if (error instanceof ApiError && (error.kind === "not-found" || error.kind === "invalid")) notFound();
    throw error;
  }
});

/** Fiche pour un récapitulatif : `null` si elle ne peut pas être lue. */
export async function getSiteOrNull(siteId: string) {
  try {
    return (await getPublicSite({ path: { siteId } })).data;
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

export async function getAgencies(organizationId: string) {
  return (await listPublicOrganizationSites({ path: { organizationId }, query: { size: 100 } })).data.items;
}

/** Catégories de permis pour le filtre ; liste vide si le service ne répond pas (le filtre est masqué). */
export async function getLicenceCategories() {
  try {
    return (await listLicenceCategories()).data;
  } catch {
    return [];
  }
}

/** Villes et quartiers des listes de filtres. */
export async function getLocations() {
  // maquette-only : absent du contrat officiel
  return (await listPublicLocations()).data;
}

/** Derniers avis d'un site ; liste vide si le service ne répond pas. */
export async function getSiteReviews(siteId: string) {
  // Semestre 2 au contrat, demandé par la maquette de la fiche.
  try {
    return (await listSiteReviews({ path: { siteId }, query: { size: 10 } })).data.items;
  } catch {
    return [];
  }
}
