import Link from "next/link";
import { getSiteOffers } from "@/entities/catalog/server";
import type { OfferStatus } from "@/shared/api";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { formatMoney } from "@/shared/lib";
import { ButtonLink, EmptyState, Pagination, StatusBadge, dashboardStyles as styles, pageStyles } from "@/shared/ui";

const PAGE_SIZE = 20;
const FILTERS: { value: OfferStatus | undefined; label: string }[] = [
  { value: undefined, label: "Toutes" },
  { value: "DRAFT", label: "Brouillons" },
  { value: "PUBLISHED", label: "Publiées" },
  { value: "WITHDRAWN", label: "Retirées" },
  { value: "EXPIRED", label: "Expirées" }
];

export async function OfferListPage({ status, page }: { status: string | undefined; page: number }) {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const current = FILTERS.find(filter => filter.value === status)?.value;
  const result = await getSiteOffers(active.id, current, page, PAGE_SIZE);
  const href = (value: OfferStatus | undefined, target = 0) => `/gerant/offres?${new URLSearchParams({ ...(value ? { status: value } : {}), ...(target ? { page: String(target) } : {}) })}`;
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1>Offres • {active.label}</h1>
        <ButtonLink href="/gerant/offres/nouvelle" variant="primary">
          Nouvelle offre
        </ButtonLink>
      </header>
      <nav aria-label="État des offres">
        <ul className={styles.tabs}>
          {FILTERS.map(filter => (
            <li key={filter.label}>
              <Link href={href(filter.value)} aria-current={filter.value === current ? "page" : undefined}>
                {filter.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {result.items.length === 0 ? (
        <EmptyState title="Aucune offre" description="Aucune offre dans cette catégorie." />
      ) : (
        <>
          <ul className={pageStyles.grid}>
            {result.items.map(offer => (
              <li key={offer.id} className={styles.panel} aria-label={offer.name}>
                <h2>
                  <Link href={`/gerant/offres/${offer.id}`}>{offer.name}</Link>
                </h2>
                <StatusBadge status={offer.status} />
                <p className={styles.value}>{formatMoney(offer.totalPrice.amount)}</p>
                <p>
                  Permis {offer.licenceCategory} • version {offer.versionNumber}
                </p>
              </li>
            ))}
          </ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={result.totalItems} hrefFor={target => href(current, target)} />
        </>
      )}
    </div>
  );
}
