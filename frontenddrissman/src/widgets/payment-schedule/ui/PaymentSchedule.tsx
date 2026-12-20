import { latestPaymentByInstallment } from "@/entities/payment";
import { DownloadReceipt } from "@/features/download-receipt";
import { PayInstallment } from "@/features/pay-installment";
import type { EnrollmentAccount, Payment } from "@/shared/api";
import { formatCalendarDate, formatDate, formatMoney } from "@/shared/lib";
import { StatusBadge, pageStyles } from "@/shared/ui";
import styles from "./PaymentSchedule.module.css";

export type PaymentScheduleProps = {
  enrollmentId: string;
  account: EnrollmentAccount;
  /** Paiements récents, du plus récent au plus ancien. */
  payments: Payment[];
  /** Le paiement n'est proposé qu'une fois le dossier soumis. */
  payable: boolean;
  /** Au retour de la page du fournisseur : affiche aussi l'issue d'un paiement échoué ou remboursé. */
  showLastOutcome?: boolean;
  allowLocalRedirect?: boolean;
};

/**
 * Échéancier. « Payé » vient uniquement du compte lu sur le serveur (statut d'échéance PAID), jamais d'un état local.
 * Une seule échéance propose le bouton de paiement : la première non payée (un seul bouton orange par zone).
 */
export function PaymentSchedule({ enrollmentId, account, payments, payable, showLastOutcome = false, allowLocalRedirect = false }: PaymentScheduleProps) {
  const latest = latestPaymentByInstallment(payments);
  const ordered = [...account.installments].sort((a, b) => a.rank - b.rank);
  const nextDue = ordered.find(installment => installment.status !== "PAID");
  const succeeded = new Map(payments.filter(payment => payment.status === "SUCCEEDED").map(payment => [payment.installmentId, payment]));

  return (
    <div>
      <p className={styles.summary}>
        Total dû : {formatMoney(account.netDue.amount)} • Payé : {formatMoney(account.paid.amount)} • Reste à payer : {formatMoney(account.balance.amount)}
      </p>
      <ul className={pageStyles.list}>
        {ordered.map(installment => {
          const payment = latest.get(installment.id);
          const receipt = succeeded.get(installment.id);
          return (
            <li key={installment.id} className={styles.item}>
              <div className={styles.head}>
                <strong>Versement {installment.rank}</strong>
                <span>{formatMoney(installment.amount.amount)}</span>
                <StatusBadge status={installment.status} />
              </div>
              <p className={styles.meta}>{installment.status === "PAID" && installment.paidAt ? `Payé le ${formatDate(installment.paidAt)}` : `À régler avant le ${formatCalendarDate(installment.dueDate)}`}</p>
              {installment.status === "PAID" && receipt ? <DownloadReceipt paymentId={receipt.id} /> : null}
              {payable && installment.id === nextDue?.id ? (
                <PayInstallment
                  key={payment?.id ?? "new"}
                  enrollmentId={enrollmentId}
                  installmentId={installment.id}
                  amount={installment.amount.amount}
                  allowLocalRedirect={allowLocalRedirect}
                  {...(payment && (payment.status === "PENDING" || (showLastOutcome && payment.status !== "SUCCEEDED")) ? { existingPayment: payment } : {})}
                />
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
