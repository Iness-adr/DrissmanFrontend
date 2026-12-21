import Image from "next/image";
import Link from "next/link";
import { getVehicles } from "@/entities/vehicle/server";
import { SaveVehicle } from "@/features/save-vehicle";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { dashboardStyles, EmptyState, Pagination, pageStyles as styles } from "@/shared/ui";

const PAGE_SIZE = 20;

export async function FleetPage({ page }: { page: number }) {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const result = await getVehicles(active.id, page, PAGE_SIZE);
  return (
    <div className={styles.page}>
      <h1>Véhicules • {active.label}</h1>
      {result.items.length === 0 ? (
        <EmptyState title="Aucun véhicule" description="Ajoutez le premier véhicule du site." />
      ) : (
        <>
          <ul className={styles.grid}>
            {result.items.map((vehicle, index) => (
              <li key={vehicle.id} className={styles.panel}>
                <div className={dashboardStyles.picture}>
                  <Image src={`/images/showcase/car-${(index % 4) + 1}.jpg`} alt="" fill sizes="(max-width: 48rem) 100vw, 18rem" />
                </div>
                <h2>
                  <Link href={`/gerant/flotte/${vehicle.id}`}>{vehicle.registration}</Link>
                </h2>
                <p>
                  {[vehicle.brand, vehicle.model].filter(Boolean).join(" ")} • permis {vehicle.licenceCategories.join(", ")}
                </p>
              </li>
            ))}
          </ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={result.totalItems} hrefFor={target => `/gerant/flotte?page=${target}`} />
        </>
      )}
      <section className={styles.panel} aria-labelledby="ajout">
        <h2 id="ajout">Ajouter un véhicule</h2>
        <SaveVehicle siteId={active.id} />
      </section>
    </div>
  );
}
