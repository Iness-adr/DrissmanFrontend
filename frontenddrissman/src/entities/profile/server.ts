// getMyProfile – ELV-001 ; getMyNotificationPreferences – NOT-002.
import { getMyNotificationPreferences, getMyProfile } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getProfile() {
  return (await getMyProfile({ headers: await getAuthHeaders() })).data;
}

export async function getPreferences() {
  return (await getMyNotificationPreferences({ headers: await getAuthHeaders() })).data;
}
