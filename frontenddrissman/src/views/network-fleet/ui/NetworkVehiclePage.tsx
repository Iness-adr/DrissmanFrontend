import Link from "next/link";
import { getMyOrganizationId, getNetworkSites } from "@/entities/organization/server";
import { getVehicleOr404 } from "@/entities/vehicle/server";
import { SaveVehicle } from "@/features/save-vehicle";
import { dashboardStyles as styles } from "@/shared/ui";
import { VehicleActivity } from "@/widgets/vehicle-activity";

export async function NetworkVehiclePage({ vehicleId }: { vehicleId: string }) {
  const { data: vehicle, etag } = await getVehicleOr404(vehicleId);
  const organizationId = await getMyOrganizationId();
  const site = organizationId ? (await getNetworkSites(organizationId)).find(item => item.id === vehicle.siteId) : undefined;
  return (
    <div className={styles.page}>
      <p>
        <Link href="/super-gerant/flotte">Retour à la flotte</Link>
      </p>
      <h1>Véhicule {vehicle.registration}</h1>
      <p>
        Affecté au site : <Link href={`/super-gerant/sites/${vehicle.siteId}`}>{site?.name ?? "voir le site"}</Link>
      </p>
      <VehicleActivity vehicle={vehicle} manage={false} />
      <section className={styles.panel} aria-labelledby="fiche">
        <h2 id="fiche">Caractéristiques</h2>
        <SaveVehicle vehicle={vehicle} etag={etag} />
      </section>
    </div>
  );
}
