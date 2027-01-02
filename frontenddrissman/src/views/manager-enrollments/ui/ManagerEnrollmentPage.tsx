import Link from "next/link";
import { getStudentSlots } from "@/entities/availability/server";
import { EnrollmentBadges } from "@/entities/enrollment";
import { getEnrollmentDocuments, getEnrollmentOr404 } from "@/entities/enrollment/server";
import { DOCUMENT_LABELS } from "@/entities/offer";
import { METHOD_LABELS, RefundState } from "@/entities/payment";
import { getAccount, getRecentPayments } from "@/entities/payment/server";
import { ActivateEnrollment } from "@/features/activate-enrollment";
import { RefuseEnrollment } from "@/features/refuse-enrollment";
import { DocumentViewer } from "@/features/view-document";
import { formatCalendarDate, formatDate, formatMoney } from "@/shared/lib";
import { Alert, StatusBadge, WeekSlots, dashboardStyles as styles } from "@/shared/ui";
import { latestByType } from "@/widgets/document-checklist";

export async function ManagerEnrollmentPage({ enrollmentId }: { enrollmentId: string }) {
  const enrollment = await getEnrollmentOr404(enrollmentId);
  const submitted = enrollment.status !== "DRAFT";
  const refused = enrollment.status === "REFUSED";
  const [documents, account, payments, slots] = await Promise.all([getEnrollmentDocuments(enrollment.id), submitted ? getAccount(enrollment.id) : null, submitted ? getRecentPayments(enrollment.id) : [], enrollment.status === "ACTIVE" ? getStudentSlots(enrollment.id) : null]);
  return (
    <div className={styles.page}>
      <p>
        <Link href="/gerant/inscriptions">Retour aux inscriptions</Link>
      </p>
      <h1>Inscription de {enrollment.student.displayName}</h1>
      <p>
        {enrollment.offerName ? `${enrollment.offerName} • ` : ""}Permis {enrollment.licenceCategory}
      </p>
      <EnrollmentBadges enrollment={enrollment} />
      {refused && enrollment.fileDecisionReason ? (
        <Alert variant="warning" title="Motif du refus">
          {enrollment.fileDecisionReason}
        </Alert>
      ) : null}

      <section className={styles.panel} aria-labelledby="pieces">
        <h2 id="pieces">Pièces</h2>
        <ul className={styles.stack}>
          {[...latestByType(documents.documents)].map(([type, document]) => (
            <li key={type} aria-label={DOCUMENT_LABELS[type]}>
              {DOCUMENT_LABELS[type]} <StatusBadge status={document.status} /> <DocumentViewer source={{ kind: "enrollment-document", id: document.id }} title={DOCUMENT_LABELS[type]} />
            </li>
          ))}
        </ul>
      </section>

      {account ? (
        <section className={styles.panel} aria-labelledby="echeances">
          <h2 id="echeances">Échéances</h2>
          <p>
            Total dû : {formatMoney(account.netDue.amount)} • Payé : {formatMoney(account.paid.amount)}
            {refused ? "" : ` • Reste à payer : ${formatMoney(account.balance.amount)}`}
          </p>
          <ul>
            {account.installments.map(installment => (
              <li key={installment.id}>
                Échéance {installment.rank} • {formatMoney(installment.amount.amount)} • {formatCalendarDate(installment.dueDate)} <StatusBadge status={installment.status} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {payments.length > 0 ? (
        <section className={styles.panel} aria-labelledby="paiements">
          <h2 id="paiements">Paiements</h2>
          <ul className={styles.stack}>
            {payments.map(payment => (
              <li key={payment.id}>
                {formatDate(payment.createdAt)} • {formatMoney(payment.amount.amount)} • {METHOD_LABELS[payment.method]}
                {payment.providerReference ? ` • ${payment.providerReference}` : ""} <StatusBadge status={payment.status} />
                <RefundState payment={payment} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {slots ? (
        <section className={styles.panel} aria-labelledby="disponibilites">
          <h2 id="disponibilites">Plages habituelles de l’élève (heure de Douala)</h2>
          {slots.length > 0 ? <WeekSlots slots={slots} /> : <p>Aucune plage indiquée : l’élève est considéré comme disponible.</p>}
        </section>
      ) : null}

      {enrollment.status === "SUBMITTED" ? (
        <section className={styles.panel} aria-labelledby="validation">
          <h2 id="validation">Validation de l’inscription</h2>
          <div className={styles.stack}>
            <p>La validation demande un dossier complet et la première échéance payée.</p>
            <ActivateEnrollment enrollmentId={enrollment.id} />
            <p>Vous pouvez aussi refuser l’inscription : l’élève lira votre motif. Si l’élève a déjà payé, une demande de remboursement est ouverte.</p>
            <div>
              <RefuseEnrollment enrollmentId={enrollment.id} studentName={enrollment.student.displayName} />
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
