import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getVehicleWithEtag } from "@/entities/vehicle/server";
import { DeclareUnavailability } from "@/features/declare-unavailability";
import { SaveVehicle } from "@/features/save-vehicle";
import { ApiError } from "@/shared/api";
import { pageStyles as styles } from "@/shared/ui";

export async function VehiclePage({ vehicleId }: { vehicleId: string }) {
  if (!z.guid().safeParse(vehicleId).success) notFound();
  const { data: vehicle, etag } = await getVehicleWithEtag(vehicleId).catch((error: unknown) => {
    if (error instanceof ApiError && (error.kind === "not-found" || error.kind === "forbidden")) notFound();
    throw error;
  });
  return (
    <div className={styles.page}>
      <p>
        <Link href="/gerant/flotte">Retour aux véhicules</Link>
      </p>
      <h1>Véhicule {vehicle.registration}</h1>
      <section className={styles.panel} aria-labelledby="fiche">
        <h2 id="fiche">Fiche</h2>
        <SaveVehicle key={etag ?? vehicle.version} siteId={vehicle.siteId} vehicle={vehicle} etag={etag} />
      </section>
      <section className={styles.panel} aria-labelledby="maintenance">
        <h2 id="maintenance">Maintenance</h2>
        <DeclareUnavailability target={{ kind: "vehicle", id: vehicle.id }} />
      </section>
    </div>
  );
}
