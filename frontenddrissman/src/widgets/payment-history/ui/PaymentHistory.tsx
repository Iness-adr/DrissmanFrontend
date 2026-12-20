import { METHOD_LABELS } from "@/entities/payment";
import { DownloadReceipt } from "@/features/download-receipt";
import type { Payment } from "@/shared/api";
import { formatDateTime, formatMoney } from "@/shared/lib";
import { EmptyState, StatusBadge, pageStyles } from "@/shared/ui";

/** Historique des paiements (page fournie par le serveur). Le reçu n'est proposé que pour un paiement SUCCEEDED. */
export function PaymentHistory({ payments }: { payments: Payment[] }) {
  if (payments.length === 0) return <EmptyState title="Aucun paiement pour le moment" description="Vos paiements apparaîtront ici dès le premier versement." />;
  return (
    <div className={pageStyles.scroll}>
      <table className={pageStyles.table}>
        <caption className="sr-only">Historique des paiements</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Montant</th>
            <th scope="col">Mode</th>
            <th scope="col">Statut</th>
            <th scope="col">Reçu</th>
          </tr>
        </thead>
        <tbody>
          {payments.map(payment => (
            <tr key={payment.id}>
              <td>{formatDateTime(payment.createdAt)}</td>
              <td>{formatMoney(payment.amount.amount)}</td>
              <td>{METHOD_LABELS[payment.method]}</td>
              <td>
                <StatusBadge status={payment.status} />
              </td>
              <td>{payment.status === "SUCCEEDED" ? <DownloadReceipt paymentId={payment.id} /> : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
