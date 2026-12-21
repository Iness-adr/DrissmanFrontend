import { getRoleAssignments } from "@/entities/platform/server";
import { AddRole, RevokeRole } from "@/features/manage-roles";
import { formatDate } from "@/shared/lib";
import { dashboardStyles as styles, EmptyState, Pagination } from "@/shared/ui";

const PAGE_SIZE = 10;
const LABELS: Record<string, string> = { SUPER_GERANT: "Super-gérant", SUPER_ADMIN: "Super-administrateur" };

export async function AdminRolesPage({ page }: { page: number }) {
  const list = await getRoleAssignments(page, PAGE_SIZE);

  return (
    <div className={styles.page}>
      <h1>Utilisateurs</h1>
      <div className={styles.two}>
        <section className={styles.panel} aria-labelledby="roles">
          <h2 id="roles">Rôles de la plateforme</h2>
          {list.items.length === 0 ? <EmptyState title="Aucun rôle" description="Aucun rôle attribué." /> : null}
          <ul className={styles.rows}>
            {list.items.map(item => (
              <li key={item.id}>
                <span>
                  <strong>{LABELS[item.role] ?? item.role}</strong>
                  <br />
                  Compte {item.userId.slice(0, 8)} • depuis le {formatDate(item.grantedAt)}
                </span>
                {item.revokedAt ? <span>Révoqué le {formatDate(item.revokedAt)}</span> : <RevokeRole roleAssignmentId={item.id} about={`compte ${item.userId.slice(0, 8)}`} />}
              </li>
            ))}
          </ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={list.totalItems} hrefFor={target => `/admin/roles?page=${target}`} />
        </section>
        <section className={styles.panel} aria-labelledby="attribuer">
          <h2 id="attribuer">Attribuer un rôle</h2>
          <AddRole />
        </section>
      </div>
    </div>
  );
}
