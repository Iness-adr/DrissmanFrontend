import Link from "next/link";
import { getDashboard, getSiteBalances, getSitePayments, getSiteReceivables } from "@/entities/finance/server";
import { METHOD_LABELS, RefundState } from "@/entities/payment";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { cx, formatCalendarDate, formatDate, formatMoney, lastMonths } from "@/shared/lib";
import { dashboardStyles as styles, EmptyState, Pagination, pageStyles, StatusBadge } from "@/shared/ui";
import { financesHref, type FinancesParams } from "../model/params";

const PAGE_SIZE = 10;

/** Paiements des élèves et sommes restant dues, sans aucune dépense de l'auto-école (décision 8). */
export async function FinancesPage({ params }: { params: FinancesParams }) {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const month = lastMonths(new Date(), 1)[0]!;
  const [figures, received, payments, balances, receivables, late] = await Promise.all([
    getDashboard(active.id, month.from, month.to),
    getSitePayments(active.id, 0, 1, { status: "SUCCEEDED", from: month.from, to: month.to }),
    getSitePayments(active.id, params.page, PAGE_SIZE),
    getSiteBalances(active.id, !params.everyone, params.soldes, PAGE_SIZE),
    getSiteReceivables(active.id, params.overdueOnly, params.echeances, PAGE_SIZE),
    getSiteReceivables(active.id, true, 0, 1)
  ]);
  // Brut et net restent tels quels jusqu'à la réponse à P-10.
  const totals: [string, string][] = [
    ["Paiements reçus ce mois (brut)", formatMoney(figures.grossCollected.amount)],
    ["Paiements reçus ce mois (net)", formatMoney(figures.netCollected.amount)],
    ["Paiements confirmés ce mois", String(received.totalItems)],
    ["Élèves non soldés", figures.unsettledStudents === undefined ? "Indisponible" : String(figures.unsettledStudents)],
    ["Reste à payer par les élèves", figures.outstandingAmount ? formatMoney(figures.outstandingAmount.amount) : "Indisponible"],
    [`Échéances en retard : ${late.totalItems}`, formatMoney(figures.overdueAmount.amount)]
  ];

  return (
    <div className={styles.page}>
      <h1>Suivi des paiements • {active.label}</h1>
      <ul className={styles.stats}>
        {totals.map(([label, value]) => (
          <li key={label}>
            <div>
              <span>{label}</span>
              <span className={styles.value}>{value}</span>
            </div>
          </li>
        ))}
      </ul>

      <section className={styles.panel} aria-labelledby="soldes-titre" id="soldes">
        <header className={styles.head}>
          <h2 id="soldes-titre">Solde par élève</h2>
          <Link href={financesHref(params, { everyone: !params.everyone, soldes: 0 }, "soldes")}>{params.everyone ? "Seulement les élèves non soldés" : "Afficher aussi les élèves soldés"}</Link>
        </header>
        {balances.items.length === 0 ? (
          <EmptyState title="Tous les élèves sont soldés" />
        ) : (
          <>
            <div className={pageStyles.scroll} tabIndex={0} role="region" aria-label="Liste des soldes">
              <table className={pageStyles.table}>
                <caption className="sr-only">Solde de chaque inscription</caption>
                <thead>
                  <tr>
                    <th scope="col">Élève</th>
                    <th scope="col">Offre</th>
                    <th scope="col">Total dû</th>
                    <th scope="col">Payé</th>
                    <th scope="col">Reste à payer</th>
                    <th scope="col">Échéances</th>
                  </tr>
                </thead>
                <tbody>
                  {balances.items.map(item => (
                    <tr key={item.enrollmentId}>
                      <th scope="row">
                        <Link href={`/gerant/inscriptions/${item.enrollmentId}`}>{item.student.displayName}</Link>
                      </th>
                      <td>{item.offerName ?? `Permis ${item.licenceCategory}`}</td>
                      <td>{formatMoney(item.netDue.amount)}</td>
                      <td>{formatMoney(item.paid.amount)}</td>
                      <td>
                        <strong>{formatMoney(item.balance.amount)}</strong>
                      </td>
                      <td>{item.overdueAmount.amount > 0 ? `En retard : ${formatMoney(item.overdueAmount.amount)}` : item.nextDueDate ? `Prochaine le ${formatCalendarDate(item.nextDueDate)}` : "Soldé"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={params.soldes} size={PAGE_SIZE} totalItems={balances.totalItems} hrefFor={soldes => financesHref(params, { soldes }, "soldes")} />
          </>
        )}
      </section>

      <section className={styles.panel} aria-labelledby="paiements-titre" id="paiements">
        <h2 id="paiements-titre">Historique des paiements</h2>
        {payments.items.length === 0 ? (
          <EmptyState title="Aucun paiement" description="Les paiements du site apparaissent ici." />
        ) : (
          <>
            <div className={pageStyles.scroll} tabIndex={0} role="region" aria-label="Liste des paiements">
              <table className={cx(pageStyles.table, pageStyles.dense)}>
                <caption className="sr-only">Paiements du site</caption>
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Élève</th>
                    <th scope="col">Offre</th>
                    <th scope="col">Versement</th>
                    <th scope="col">Montant</th>
                    <th scope="col">Moyen</th>
                    <th scope="col">Référence</th>
                    <th scope="col">État</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.items.map(payment => (
                    <tr key={payment.id}>
                      <th scope="row">{formatDate(payment.createdAt)}</th>
                      <td>
                        <Link href={`/gerant/inscriptions/${payment.enrollmentId}`}>{payment.student?.displayName ?? "Voir l’inscription"}</Link>
                      </td>
                      <td>{payment.offerName ?? "—"}</td>
                      <td>{payment.installmentRank ?? "—"}</td>
                      <td>{formatMoney(payment.amount.amount)}</td>
                      <td>{METHOD_LABELS[payment.method]}</td>
                      <td>{payment.providerReference ?? "—"}</td>
                      <td>
                        <StatusBadge status={payment.status} />
                        <RefundState payment={payment} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={params.page} size={PAGE_SIZE} totalItems={payments.totalItems} hrefFor={page => financesHref(params, { page }, "paiements")} />
          </>
        )}
      </section>

      <section className={styles.panel} aria-labelledby="echeances-titre" id="echeances">
        <header className={styles.head}>
          <h2 id="echeances-titre">Situation des échéances</h2>
          <Link href={financesHref(params, { overdueOnly: !params.overdueOnly, echeances: 0 }, "echeances")}>{params.overdueOnly ? "Tout afficher" : "Seulement les retards"}</Link>
        </header>
        {receivables.items.length === 0 ? (
          <EmptyState title={params.overdueOnly ? "Aucun retard" : "Aucune échéance à venir"} />
        ) : (
          <>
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
            <Pagination page={params.echeances} size={PAGE_SIZE} totalItems={receivables.totalItems} hrefFor={echeances => financesHref(params, { echeances }, "echeances")} />
          </>
        )}
      </section>
    </div>
  );
}
