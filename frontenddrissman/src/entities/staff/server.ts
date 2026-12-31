// listAssignments – ORG-004 ; getInstructorAvailability – GER-012 ; listMyStudents – MON-003.
import { getInstructorAvailability, listAssignments, listMyStudents, type Role } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getAssignments(siteId: string, role: Role | undefined, page: number, size: number) {
  return (await listAssignments({ path: { siteId }, query: { page, size, ...(role ? { role } : {}) }, headers: await getAuthHeaders() })).data;
}

/** Affectations de plusieurs sites, avec le nom du site ; une même personne peut y avoir des affectations terminées. */
export async function getNetworkStaff(sites: { id: string; name: string }[]) {
  const pages = await Promise.all(sites.map(async site => (await getAssignments(site.id, undefined, 0, 100)).items.map(item => ({ ...item, siteName: site.name }))));
  const all = pages.flat();
  const active = all.filter(item => !item.revokedAt);
  const busy = new Set(active.map(item => item.user.id));
  const former = new Map(all.filter(item => !busy.has(item.user.id)).map(item => [item.user.id, { id: item.user.id, name: item.user.displayName }]));
  return { active, former: [...former.values()] };
}

/** Élèves du moniteur connecté : une ligne par inscription ayant une séance avec lui, quelle que soit la date. */
export async function getMyStudents(page: number, size: number) {
  // maquette-only : absent du contrat officiel
  return (await listMyStudents({ query: { page, size }, headers: await getAuthHeaders() })).data;
}

/** Moniteurs en poste, pour les listes de choix (100 au plus). */
export async function getActiveInstructors(siteId: string) {
  return (await getAssignments(siteId, "MONITEUR", 0, 100)).items.filter(item => !item.revokedAt).map(item => ({ id: item.user.id, name: item.user.displayName, categories: item.licenceCategories ?? [] }));
}

export async function getAvailability(instructorId: string) {
  return (await getInstructorAvailability({ path: { instructorId }, headers: await getAuthHeaders() })).data;
}
