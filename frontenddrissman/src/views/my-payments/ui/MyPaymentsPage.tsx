import Link from "next/link";
import { getMyEnrollments } from "@/entities/enrollment/server";
import { SETTLEMENT_LABELS, settlementState } from "@/entities/payment";
import { getAccount, getPaymentHistory } from "@/entities/payment/server";
import { formatMoney } from "@/shared/lib";
import { EmptyState, Pagination, pageStyles as styles } from "@/shared/ui";
import { PaymentHistory } from "@/widgets/payment-history";
import { PaymentSchedule } from "@/widgets/payment-schedule";

const HISTORY_SIZE = 10;

/**
 * Solde, échéancier et historique d'une inscription soumise. Le paiement se fait depuis le suivi du dossier.
 * L'historique est paginé par le serveur (`?page=`) ; `?inscription=` choisit l'inscription quand il y en a plusieurs.
 */
export async function MyPaymentsPage({ enrollmentId, page }: { enrollmentId?: string | undefined; page: number }) {
  const enrollments = (await getMyEnrollments(0)).items.filter(enrollment => enrollment.status !== "DRAFT");
  const selected = enrollments.find(enrollment => enrollment.id === enrollmentId) ?? enrollments[0];

  if (!selected) {
    return (
      <div className={styles.page}>
        <h1>Paiements</h1>
        <EmptyState title="Aucun paiement à afficher" description="Votre échéancier apparaît dès que vous avez soumis un dossier d’inscription." />
      </div>
    );
  }

  const [account, history] = await Promise.all([getAccount(selected.id), getPaymentHistory(selected.id, page, HISTORY_SIZE)]);
  const refused = selected.status === "REFUSED";
  const base = `/eleve/paiements?inscription=${selected.id}`;

  return (
    <div className={styles.page}>
      <h1>Paiements</h1>
      {enrollments.length > 1 ? (
        <nav aria-label="Inscriptions">
          <ul className={styles.list}>
            {enrollments.map(enrollment => (
              <li key={enrollment.id}>
                <Link href={`/eleve/paiements?inscription=${enrollment.id}`} aria-current={enrollment.id === selected.id ? "page" : undefined}>
                  Permis {enrollment.licenceCategory}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      <section className={styles.panel} aria-labelledby="solde">
        <h2 id="solde">Solde • Permis {selected.licenceCategory}</h2>
        {refused ? (
          <p>Cette inscription est refusée : vous n’avez plus rien à payer. Un remboursement demandé apparaît dans l’historique.</p>
        ) : (
          <>
            <p>
              {SETTLEMENT_LABELS[settlementState(account.installments)]} • Reste à payer : {formatMoney(account.balance.amount)} sur {formatMoney(account.netDue.amount)}
            </p>
            <PaymentSchedule enrollmentId={selected.id} account={account} payments={history.items} payable={false} />
          </>
        )}
        <p>
          <Link href={`/eleve/inscriptions/${selected.id}`}>{refused ? "Voir le motif du refus" : "Payer ou suivre mon dossier"}</Link>
        </p>
      </section>

      <section className={styles.panel} aria-labelledby="historique">
        <h2 id="historique">Historique</h2>
        <PaymentHistory payments={history.items} />
        {history.totalItems > HISTORY_SIZE ? <Pagination page={page} size={HISTORY_SIZE} totalItems={history.totalItems} hrefFor={target => `${base}&page=${target}`} /> : null}
      </section>
    </div>
  );
}
