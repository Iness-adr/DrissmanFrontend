import Link from "next/link";
import { getVehicleOr404 } from "@/entities/vehicle/server";
import { dashboardStyles as styles } from "@/shared/ui";
import { VehicleActivity } from "@/widgets/vehicle-activity";

export async function VehiclePage({ vehicleId }: { vehicleId: string }) {
  const { data: vehicle } = await getVehicleOr404(vehicleId);
  return (
    <div className={styles.page}>
      <p>
        <Link href="/gerant/flotte">Retour aux véhicules</Link>
      </p>
      <h1>Véhicule {vehicle.registration}</h1>
      <p>
        {[vehicle.brand, vehicle.model].filter(Boolean).join(" ")} • permis {vehicle.licenceCategories.join(", ")}
      </p>
      <VehicleActivity vehicle={vehicle} manage />
    </div>
  );
}
