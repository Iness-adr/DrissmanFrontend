// listVehicles, getVehicle – GER-011 ; listOrganizationVehicles – SG-005 ; listVehicleUnavailabilities – GER-012.
import { notFound } from "next/navigation";
import { z } from "zod";
import { ApiError, getVehicle, listOrganizationVehicles, listVehicles, listVehicleUnavailabilities, withEtag, type Vehicle } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";
import { vehicleState } from "./model/state";

export async function getVehicles(siteId: string, page: number, size: number) {
  return (await listVehicles({ path: { siteId }, query: { page, size }, headers: await getAuthHeaders() })).data;
}

/** Flotte de tous les sites de l'organisation. */
export async function getOrganizationVehicles(organizationId: string, page: number, size: number) {
  // maquette-only : absent du contrat officiel
  return (await listOrganizationVehicles({ path: { organizationId }, query: { page, size }, headers: await getAuthHeaders() })).data;
}

export async function getVehicleOr404(vehicleId: string) {
  if (!z.guid().safeParse(vehicleId).success) notFound();
  try {
    return await withEtag(getVehicle({ path: { vehicleId }, headers: await getAuthHeaders() }));
  } catch (error) {
    if (error instanceof ApiError && (error.kind === "not-found" || error.kind === "forbidden")) notFound();
    throw error;
  }
}

/** Indisponibilités en cours et à venir, de la plus proche à la plus lointaine. */
async function getVehicleUnavailabilities(vehicleId: string) {
  // maquette-only : absent du contrat officiel
  return (await listVehicleUnavailabilities({ path: { vehicleId }, query: { from: new Date().toISOString(), page: 0, size: 100, sort: "startsAt" }, headers: await getAuthHeaders() })).data.items;
}

/** Indisponibilités d'un véhicule et phrase qui résume son état. */
export async function getVehicleAvailability(vehicleId: string) {
  const unavailabilities = await getVehicleUnavailabilities(vehicleId);
  return { unavailabilities, state: vehicleState(unavailabilities, Date.now()) };
}

/** Disponibilité de chaque véhicule d'une page de liste ; `null` si une lecture échoue, sans bloquer les autres. */
export async function getVehicleStates(vehicles: Vehicle[]): Promise<(string | null)[]> {
  return Promise.all(vehicles.map(vehicle => getVehicleAvailability(vehicle.id).then(({ state }) => state, () => null)));
}
