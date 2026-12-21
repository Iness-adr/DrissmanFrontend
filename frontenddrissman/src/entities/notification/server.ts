// listMyNotifications – NOT-001. Filtre « non lues » et pages appliqués par le serveur.
import { listMyNotifications } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getNotifications(unreadOnly: boolean, page: number, size: number) {
  return (await listMyNotifications({ query: { unreadOnly, page, size, sort: "-createdAt" }, headers: await getAuthHeaders() })).data;
}

/** Nombre de non lues pour l'en-tête ; `null` si indisponible : l'en-tête ne doit pas casser la page. */
export async function countUnread(): Promise<number | null> {
  try {
    return (await getNotifications(true, 0, 1)).totalItems;
  } catch {
    return null;
  }
}
