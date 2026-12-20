import Link from "next/link";
import { getMyEnrollments } from "@/entities/enrollment/server";
import { getAccount, getRecentPayments } from "@/entities/payment/server";
import { EmptyState, pageStyles as styles } from "@/shared/ui";
import { PaymentSchedule } from "@/widgets/payment-schedule";

/** Échéanciers et reçus de toutes les inscriptions soumises. Le paiement lui-même se fait depuis le suivi du dossier. */
export async function MyPaymentsPage() {
  const enrollments = (await getMyEnrollments(0)).items.filter(enrollment => enrollment.status !== "DRAFT");
  const accounts = await Promise.all(enrollments.map(async enrollment => ({ enrollment, account: await getAccount(enrollment.id), payments: await getRecentPayments(enrollment.id) })));
  return (
    <div className={styles.page}>
      <h1>Paiements</h1>
      {accounts.length === 0 ? (
        <EmptyState title="Aucun paiement à afficher" description="Votre échéancier apparaît dès que vous avez soumis un dossier d’inscription." />
      ) : (
        accounts.map(({ enrollment, account, payments }) => (
          <section key={enrollment.id} className={styles.panel} aria-label={`Permis ${enrollment.licenceCategory}`}>
            <h2>Permis {enrollment.licenceCategory}</h2>
            <PaymentSchedule enrollmentId={enrollment.id} account={account} payments={payments} payable={false} />
            <p>
              <Link href={`/eleve/inscriptions/${enrollment.id}`}>Payer ou suivre mon dossier</Link>
            </p>
          </section>
        ))
      )}
    </div>
  );
}
