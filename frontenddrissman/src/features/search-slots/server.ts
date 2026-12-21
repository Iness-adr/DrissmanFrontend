// searchSlots – GER-007. Lecture réservée au serveur.
// pending-decision: recherche de créneaux à partir des seules disponibilités moniteurs et véhicules ; l'élève n'en saisit pas (EF-ELV-013 non repris).
import { searchSlots, type SearchSlotsData } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function findSlots(siteId: string, query: SearchSlotsData["query"]) {
  return (await searchSlots({ path: { siteId }, query, headers: await getAuthHeaders() })).data;
}
