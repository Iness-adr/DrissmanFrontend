import type { Payment } from "@/shared/api";
import { formatDate, formatMoney } from "@/shared/lib";
import { StatusBadge } from "@/shared/ui";

/** Remboursement rattaché à un paiement, s'il y en a un. Sa décision et son versement viendront au lot 10. */
export function RefundState({ payment }: { payment: Pick<Payment, "refund"> }) {
  // maquette-only : absent du contrat officiel (refund)
  const { refund } = payment;
  if (!refund) return null;
  return (
    <p>
      Remboursement de {formatMoney(refund.amount.amount)} <StatusBadge status={refund.status} /> le {formatDate(refund.createdAt)}
    </p>
  );
}
