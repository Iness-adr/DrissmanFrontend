import { VehicleCard } from "@/entities/vehicle";
import { getVehicles, getVehicleStates } from "@/entities/vehicle/server";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { EmptyState, Pagination, pageStyles as styles } from "@/shared/ui";

const PAGE_SIZE = 20;

/** Le super-gérant administre le parc ; le gérant suit la disponibilité et l'occupation des véhicules de son site (décision 9). */
export async function FleetPage({ page }: { page: number }) {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const result = await getVehicles(active.id, page, PAGE_SIZE);
  const states = await getVehicleStates(result.items);
  return (
    <div className={styles.page}>
      <h1>Véhicules • {active.label}</h1>
      <p>Le super-gérant ajoute et modifie les véhicules. Ouvrez un véhicule pour voir son occupation ou déclarer une indisponibilité.</p>
      {result.items.length === 0 ? (
        <EmptyState title="Aucun véhicule" description="Aucun véhicule n’est affecté à ce site." />
      ) : (
        <>
          <ul className={styles.grid}>
            {result.items.map((vehicle, index) => (
              <VehicleCard key={vehicle.id} vehicle={vehicle} index={index} href={`/gerant/flotte/${vehicle.id}`} state={states[index] ?? null} />
            ))}
          </ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={result.totalItems} hrefFor={target => `/gerant/flotte?page=${target}`} />
        </>
      )}
    </div>
  );
}
