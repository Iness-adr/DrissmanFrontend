// listVehicles, getVehicle – GER-011.
import { getVehicle, listVehicles, withEtag } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export async function getVehicles(siteId: string, page: number, size: number) {
  return (await listVehicles({ path: { siteId }, query: { page, size }, headers: await getAuthHeaders() })).data;
}

export async function getVehicleWithEtag(vehicleId: string) {
  return withEtag(getVehicle({ path: { vehicleId }, headers: await getAuthHeaders() }));
}
