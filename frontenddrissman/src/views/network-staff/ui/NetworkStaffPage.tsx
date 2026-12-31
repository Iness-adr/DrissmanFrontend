import { SiteTabs } from "@/entities/organization";
import { getMyOrganizationId, getNetworkSites } from "@/entities/organization/server";
import { ROLE_LABELS } from "@/entities/staff";
import { getNetworkStaff } from "@/entities/staff/server";
import { AddAssignment, RevokeAssignment } from "@/features/manage-staff";
import { formatDate } from "@/shared/lib";
import { dashboardStyles as styles, EmptyState } from "@/shared/ui";

/** Personnel de toute l'organisation. Seul le super-gérant affecte et révoque (décision 1). */
export async function NetworkStaffPage({ siteId }: { siteId?: string | undefined }) {
  const organizationId = await getMyOrganizationId();
  if (!organizationId) return <EmptyState title="Aucune auto-école" description="Aucune auto-école n’est rattachée à votre compte." />;
  const sites = await getNetworkSites(organizationId);
  if (sites.length === 0) return <EmptyState title="Aucun site" description="Ajoutez un site avant d’affecter du personnel." />;
  const site = sites.find(item => item.id === siteId);
  const { active, former } = await getNetworkStaff(sites);
  const staff = active.filter(item => !site || item.siteId === site.id).sort((a, b) => a.user.displayName.localeCompare(b.user.displayName, "fr"));

  return (
    <div className={styles.page}>
      <h1>Personnel</h1>
      <SiteTabs sites={sites} current={site?.id} path="/super-gerant/personnel" />
      <div className={styles.two}>
        <section className={styles.panel} aria-labelledby="equipe">
          <h2 id="equipe">{site ? `Équipe • ${site.name}` : "Toute l’équipe"}</h2>
          {staff.length === 0 ? <EmptyState title="Aucune affectation" description="Personne n’est affecté à ce site." /> : null}
          <ul className={styles.rows}>
            {staff.map(item => (
              <li key={item.id}>
                <span>
                  <strong>{item.user.displayName}</strong>
                  <br />
                  {ROLE_LABELS[item.role] ?? item.role}
                  {item.licenceCategories?.length ? ` • permis ${item.licenceCategories.join(", ")}` : ""}
                  <br />
                  {item.siteName} • depuis le {formatDate(item.startedAt)}
                </span>
                <RevokeAssignment assignmentId={item.id} name={item.user.displayName} />
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.panel} aria-labelledby="affecter">
          <h2 id="affecter">Affecter une personne</h2>
          <p>Un moniteur travaille sur un seul site. Pour le changer de site, révoquez d’abord son affectation.</p>
          <AddAssignment key={site?.id} sites={site ? [site, ...sites.filter(item => item !== site)] : sites} people={former} />
        </section>
      </div>
    </div>
  );
}
