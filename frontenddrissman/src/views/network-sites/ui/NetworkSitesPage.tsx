import Link from "next/link";
import { getMyOrganizationId, getNetworkSites } from "@/entities/organization/server";
import { CreateSite } from "@/features/create-site";
import { dashboardStyles as styles, EmptyState, StatusBadge } from "@/shared/ui";

export async function NetworkSitesPage() {
  const organizationId = await getMyOrganizationId();
  if (!organizationId) return <EmptyState title="Aucune auto-école" description="Aucune auto-école n’est rattachée à votre compte." />;
  const sites = await getNetworkSites(organizationId);

  return (
    <div className={styles.page}>
      <h1>Sites</h1>
      <div className={styles.two}>
        <section className={styles.panel} aria-labelledby="liste">
          <h2 id="liste">Sites du réseau</h2>
          {sites.length === 0 ? <EmptyState title="Aucun site" description="Ajoutez le premier site." /> : null}
          <ul className={styles.rows}>
            {sites.map(site => (
              <li key={site.id}>
                <span>
                  <strong>
                    <Link href={`/super-gerant/sites/${site.id}`}>{site.name}</Link>
                  </strong>
                  <br />
                  {site.address.city} • {site.phone} • Permis {site.licenceCategories.join(", ")}
                </span>
                <StatusBadge status={site.status} />
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.panel} aria-labelledby="ajout">
          <h2 id="ajout">Ajouter un site</h2>
          <CreateSite organizationId={organizationId} />
        </section>
      </div>
    </div>
  );
}
