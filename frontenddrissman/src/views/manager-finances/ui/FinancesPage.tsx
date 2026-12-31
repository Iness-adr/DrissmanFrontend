import Link from "next/link";
import { getDashboard, getSitePayments, getSiteReceivables } from "@/entities/finance/server";
import { METHOD_LABELS } from "@/entities/payment";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { formatCalendarDate, formatDate, formatMoney, lastMonths } from "@/shared/lib";
import { dashboardStyles as styles, EmptyState, Pagination, pageStyles, StatusBadge } from "@/shared/ui";

const PAGE_SIZE = 10;

/** Paiements des élèves et sommes restant dues, sans aucune dépense de l'auto-école (arbitrage 8). */
export async function FinancesPage({ page, overdueOnly }: { page: number; overdueOnly: boolean }) {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const month = lastMonths(new Date(), 1)[0]!;
  const [figures, payments, receivables] = await Promise.all([
    getDashboard(active.id, month.from, month.to),
    getSitePayments(active.id, page, PAGE_SIZE),
    getSiteReceivables(active.id, overdueOnly, 0, 20)
  ]);
  const totals = [
    ["Paiements reçus ce mois (brut)", figures.grossCollected],
    ["Paiements reçus ce mois (net)", figures.netCollected],
    ["Impayés", figures.overdueAmount]
  ] as const;

  return (
    <div className={styles.page}>
      <h1>Suivi des paiements • {active.label}</h1>
      <ul className={styles.stats}>
        {totals.map(([label, amount]) => (
          <li key={label}>
            <div>
              <span>{label}</span>
              <span className={styles.value}>{formatMoney(amount.amount)}</span>
            </div>
          </li>
        ))}
      </ul>

      <section className={styles.panel} aria-labelledby="paiements">
        <h2 id="paiements">Paiements reçus</h2>
        {payments.items.length === 0 ? (
          <EmptyState title="Aucun paiement" description="Les paiements du site apparaissent ici." />
        ) : (
          <>
            <div className={pageStyles.scroll} tabIndex={0} role="region" aria-label="Liste des paiements">
              <table className={pageStyles.table}>
                <caption className="sr-only">Paiements du site</caption>
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Montant</th>
                    <th scope="col">Moyen</th>
                    <th scope="col">État</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.items.map(payment => (
                    <tr key={payment.id}>
                      <th scope="row">{formatDate(payment.createdAt)}</th>
                      <td>{formatMoney(payment.amount.amount)}</td>
                      <td>{METHOD_LABELS[payment.method]}</td>
                      <td>
                        <StatusBadge status={payment.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} size={PAGE_SIZE} totalItems={payments.totalItems} hrefFor={target => `/gerant/finances?page=${target}${overdueOnly ? "&retard=1" : ""}`} />
          </>
        )}
      </section>

      <section className={styles.panel} aria-labelledby="creances">
        <header className={styles.head}>
          <h2 id="creances">Sommes à recouvrer</h2>
          <Link href={overdueOnly ? "/gerant/finances" : "/gerant/finances?retard=1"}>{overdueOnly ? "Tout afficher" : "Seulement les retards"}</Link>
        </header>
        {receivables.items.length === 0 ? (
          <EmptyState title="Rien à recouvrer" />
        ) : (
          <ul className={styles.rows}>
            {receivables.items.map(item => (
              <li key={item.installment.id}>
                <span>
                  {item.student.displayName} • versement {item.installment.rank} avant le {formatCalendarDate(item.installment.dueDate)}
                </span>
                <span>
                  <strong>{formatMoney(item.installment.amount.amount)}</strong>
                  {item.daysLate > 0 ? ` • ${item.daysLate} jour${item.daysLate > 1 ? "s" : ""} de retard` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
