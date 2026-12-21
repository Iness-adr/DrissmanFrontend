// getPlatformDashboard – ADM-006 ; listReviewsForModeration – ADM-004 ; listCommissionSchedules et
// listCommissions – ADM-005 ; listRoleAssignments – ADM-002.
import { getPlatformDashboard, listCommissions, listCommissionSchedules, listReviewsForModeration, listRoleAssignments, type AdminReview } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getPlatformFigures(from: string, to: string) {
  return (await getPlatformDashboard({ query: { from, to }, headers: await getAuthHeaders() })).data;
}

export async function getModerationQueue(status: AdminReview["status"], page: number, size: number) {
  return (await listReviewsForModeration({ query: { status, page, size, sort: "-createdAt" }, headers: await getAuthHeaders() })).data;
}

export async function getSchedules() {
  return (await listCommissionSchedules({ query: { page: 0, size: 20, sort: "-effectiveFrom" }, headers: await getAuthHeaders() })).data.items;
}

export async function getCommissions(page: number, size: number) {
  return (await listCommissions({ query: { page, size, sort: "-calculatedAt" }, headers: await getAuthHeaders() })).data;
}

export async function getRoleAssignments(page: number, size: number) {
  return (await listRoleAssignments({ query: { page, size, sort: "-grantedAt" }, headers: await getAuthHeaders() })).data;
}
