import Link from "next/link";
import { getNetworkSites } from "@/entities/organization/server";
import { getAssignments } from "@/entities/staff/server";
import { AddAssignment, RevokeAssignment } from "@/features/manage-staff";
import { getSessionContext } from "@/shared/auth";
import { dashboardStyles as styles, EmptyState, pageStyles } from "@/shared/ui";

const ROLE_LABELS: Record<string, string> = { GERANT: "Gérant", MONITEUR: "Moniteur", SECRETAIRE: "Secrétaire" };

export async function NetworkStaffPage({ siteId }: { siteId?: string | undefined }) {
  const organizationId = (await getSessionContext()).assignments.find(item => item.role === "SUPER_GERANT")?.organizationId;
  if (!organizationId) return <EmptyState title="Aucune auto-école" description="Aucune auto-école n’est rattachée à votre compte." />;
  const sites = await getNetworkSites(organizationId);
  const site = sites.find(item => item.id === siteId) ?? sites[0];
  if (!site) return <EmptyState title="Aucun site" description="Ajoutez un site avant d’affecter du personnel." />;
  const staff = (await getAssignments(site.id, undefined, 0, 100)).items.filter(item => !item.revokedAt);

  return (
    <div className={styles.page}>
      <h1>Personnel</h1>
      <nav aria-label="Choisir un site" className={pageStyles.row}>
        {sites.map(item => (
          <Link key={item.id} href={`/super-gerant/personnel?site=${item.id}`} aria-current={item.id === site.id ? "page" : undefined}>
            {item.name}
          </Link>
        ))}
      </nav>
      <div className={styles.two}>
        <section className={styles.panel} aria-labelledby="equipe">
          <h2 id="equipe">Équipe • {site.name}</h2>
          {staff.length === 0 ? <EmptyState title="Aucune affectation" description="Personne n’est affecté à ce site." /> : null}
          <ul className={styles.rows}>
            {staff.map(item => (
              <li key={item.id}>
                <span>
                  <strong>{item.user.displayName}</strong>
                  <br />
                  {ROLE_LABELS[item.role] ?? item.role}
                </span>
                <RevokeAssignment assignmentId={item.id} name={item.user.displayName} />
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.panel} aria-labelledby="affecter">
          <h2 id="affecter">Affecter une personne</h2>
          <AddAssignment key={site.id} siteId={site.id} roles={["GERANT", "MONITEUR", "SECRETAIRE"]} />
        </section>
      </div>
    </div>
  );
}
