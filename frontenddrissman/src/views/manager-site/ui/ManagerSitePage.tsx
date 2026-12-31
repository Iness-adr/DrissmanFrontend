import Link from "next/link";
import { getManagedSiteOr404 } from "@/entities/organization/server";
import { SaveSite } from "@/features/save-site";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { dashboardStyles as styles, EmptyState } from "@/shared/ui";

/** Fiche du site : horaires, adresse et contacts (GER-001). */
export async function ManagerSitePage() {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const { data: site, etag } = await getManagedSiteOr404(active.id);
  return (
    <div className={styles.page}>
      <h1>Fiche du site • {site.name}</h1>
      <p>
        Ces informations paraissent sur <Link href={`/sites/${site.id}`}>la page publique du site</Link>.
      </p>
      <section className={styles.panel} aria-labelledby="fiche">
        <h2 id="fiche">Adresse, contacts et horaires</h2>
        <SaveSite key={site.id} site={site} etag={etag} />
      </section>
    </div>
  );
}
