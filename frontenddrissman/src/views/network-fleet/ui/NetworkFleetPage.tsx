import { getMyOrganizationId, getNetworkSites } from "@/entities/organization/server";
import { SiteTabs } from "@/entities/organization";
import { VehicleCard } from "@/entities/vehicle";
import { getOrganizationVehicles, getVehicles, getVehicleStates } from "@/entities/vehicle/server";
import { SaveVehicle } from "@/features/save-vehicle";
import { dashboardStyles as styles, EmptyState, pageStyles, Pagination } from "@/shared/ui";

const PAGE_SIZE = 20;

/** Flotte de tous les sites (décision 9). Le transfert et la désactivation attendent P-15. */
export async function NetworkFleetPage({ siteId, page }: { siteId: string | undefined; page: number }) {
  const organizationId = await getMyOrganizationId();
  if (!organizationId) return <EmptyState title="Aucune auto-école" description="Aucune auto-école n’est rattachée à votre compte." />;
  const sites = await getNetworkSites(organizationId);
  const site = sites.find(item => item.id === siteId);
  const result = site ? await getVehicles(site.id, page, PAGE_SIZE) : await getOrganizationVehicles(organizationId, page, PAGE_SIZE);
  const states = await getVehicleStates(result.items);
  return (
    <div className={styles.page}>
      <h1>Flotte de véhicules</h1>
      <SiteTabs sites={sites} current={site?.id} path="/super-gerant/flotte" />
      {result.items.length === 0 ? (
        <EmptyState title="Aucun véhicule" description={site ? "Aucun véhicule n’est affecté à ce site." : "Ajoutez le premier véhicule."} />
      ) : (
        <>
          <ul className={pageStyles.grid}>
            {result.items.map((vehicle, index) => (
              <VehicleCard key={vehicle.id} vehicle={vehicle} index={index} href={`/super-gerant/flotte/${vehicle.id}`} state={states[index] ?? null} siteName={sites.find(item => item.id === vehicle.siteId)?.name} />
            ))}
          </ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={result.totalItems} hrefFor={target => `/super-gerant/flotte?${new URLSearchParams({ ...(site ? { site: site.id } : {}), page: String(target) })}`} />
        </>
      )}
      {sites.length > 0 ? (
        <section className={styles.panel} aria-labelledby="ajout">
          <h2 id="ajout">Ajouter un véhicule</h2>
          <SaveVehicle key={site?.id} sites={site ? [site, ...sites.filter(item => item !== site)] : sites} />
        </section>
      ) : null}
    </div>
  );
}
