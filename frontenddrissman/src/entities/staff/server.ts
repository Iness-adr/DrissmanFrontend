// listAssignments – ORG-004 ; getInstructorAvailability – GER-012.
import { getInstructorAvailability, listAssignments, type Role } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getAssignments(siteId: string, role: Role | undefined, page: number, size: number) {
  return (await listAssignments({ path: { siteId }, query: { page, size, ...(role ? { role } : {}) }, headers: await getAuthHeaders() })).data;
}

/** Moniteurs en poste, pour les listes de choix (100 au plus). */
export async function getActiveInstructors(siteId: string) {
  return (await getAssignments(siteId, "MONITEUR", 0, 100)).items.filter(item => !item.revokedAt).map(item => ({ id: item.user.id, name: item.user.displayName, categories: item.licenceCategories ?? [] }));
}

export async function getAvailability(instructorId: string) {
  return (await getInstructorAvailability({ path: { instructorId }, headers: await getAuthHeaders() })).data;
}
