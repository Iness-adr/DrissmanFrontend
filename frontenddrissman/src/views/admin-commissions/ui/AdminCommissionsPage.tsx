import { getCommissions, getSchedules } from "@/entities/platform/server";
import { CreateSchedule } from "@/features/create-commission-schedule";
import { formatDate, formatMoney } from "@/shared/lib";
import { dashboardStyles as styles, EmptyState, Pagination, pageStyles } from "@/shared/ui";

const PAGE_SIZE = 10;

export async function AdminCommissionsPage({ page }: { page: number }) {
  const [schedules, commissions] = await Promise.all([getSchedules(), getCommissions(page, PAGE_SIZE)]);

  return (
    <div className={styles.page}>
      <h1>Commissions</h1>
      <div className={styles.two}>
        <section className={styles.panel} aria-labelledby="baremes">
          <h2 id="baremes">Barèmes</h2>
          {schedules.length === 0 ? <EmptyState title="Aucun barème" description="Enregistrez le premier barème." /> : null}
          <ul className={styles.rows}>
            {schedules.map(item => (
              <li key={item.id}>
                <span>Version {item.versionNumber}</span>
                <strong>{item.ratePercent.toLocaleString("fr-FR")} %</strong>
                <span>à partir du {formatDate(item.effectiveFrom)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.panel} aria-labelledby="nouveau">
          <h2 id="nouveau">Nouveau barème</h2>
          <CreateSchedule />
        </section>
      </div>
      <section className={styles.panel} aria-labelledby="calculees">
        <h2 id="calculees">Commissions calculées</h2>
        {commissions.items.length === 0 ? (
          <EmptyState title="Aucune commission" description="Les commissions apparaissent après les paiements." />
        ) : (
          <div className={pageStyles.scroll} tabIndex={0} role="region" aria-label="Liste des commissions">
            <table className={pageStyles.table}>
              <caption className="sr-only">Commissions calculées</caption>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Montant payé</th>
                  <th scope="col">Commission</th>
                  <th scope="col">Net auto-école</th>
                </tr>
              </thead>
              <tbody>
                {commissions.items.map(item => (
                  <tr key={item.paymentId}>
                    <th scope="row">{formatDate(item.calculatedAt)}</th>
                    <td>{formatMoney(item.grossAmount.amount)}</td>
                    <td>{formatMoney(item.commission.amount)}</td>
                    <td>{formatMoney(item.organizationNet.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} size={PAGE_SIZE} totalItems={commissions.totalItems} hrefFor={target => `/admin/commissions?page=${target}`} />
      </section>
    </div>
  );
}
