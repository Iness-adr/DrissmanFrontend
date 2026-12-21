import Link from "next/link";
import { getOrganizations } from "@/entities/organization/server";
import type { OrganizationStatus } from "@/shared/api";
import { formatDate } from "@/shared/lib";
import { dashboardStyles as styles, EmptyState, Pagination, pageStyles, StatusBadge } from "@/shared/ui";

const PAGE_SIZE = 10;
export const ORGANIZATION_TABS = [
  ["PENDING", "En attente"],
  ["ACTIVE", "Actives"],
  ["SUSPENDED", "Suspendues"],
  ["REJECTED", "Rejetées"],
  ["DEACTIVATED", "Désactivées"]
] as const satisfies readonly (readonly [OrganizationStatus, string])[];

export async function AdminOrganizationsPage({ status, page }: { status?: string | undefined; page: number }) {
  const current = ORGANIZATION_TABS.find(([value]) => value === status)?.[0] ?? "PENDING";
  const [list, ...counts] = await Promise.all([getOrganizations(current, page, PAGE_SIZE), ...ORGANIZATION_TABS.map(([value]) => getOrganizations(value, 0, 1))]);

  return (
    <div className={styles.page}>
      <h1>Auto-écoles</h1>
      <nav aria-label="Filtrer par état" className={pageStyles.row}>
        {ORGANIZATION_TABS.map(([value, label], index) => (
          <Link key={value} href={`/admin/auto-ecoles?etat=${value}`} aria-current={value === current ? "page" : undefined}>
            {label} ({counts[index]?.totalItems ?? 0})
          </Link>
        ))}
      </nav>
      <section className={styles.panel} aria-label="Liste des auto-écoles">
        {list.items.length === 0 ? <EmptyState title="Aucune auto-école" description="Aucune auto-école dans cet état." /> : null}
        <ul className={styles.rows}>
          {list.items.map(item => (
            <li key={item.id}>
              <span>
                <Link href={`/admin/auto-ecoles/${item.id}`}>{item.tradeName ?? item.legalName}</Link>
                <br />
                {item.address.city} • agrément {item.approvalNumber} • {formatDate(item.createdAt)}
              </span>
              <StatusBadge status={item.status} />
            </li>
          ))}
        </ul>
        <Pagination page={page} size={PAGE_SIZE} totalItems={list.totalItems} hrefFor={target => `/admin/auto-ecoles?etat=${current}&page=${target}`} />
      </section>
    </div>
  );
}
