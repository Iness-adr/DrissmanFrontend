import type { Installment } from "@/shared/api";
import { formatMoney } from "@/shared/lib";

export function installmentText(installment: Installment): string {
  const when = installment.dueDaysAfterSubmission === 0 ? "à la soumission" : `${installment.dueDaysAfterSubmission} jours après la soumission`;
  return `Versement ${installment.rank} : ${formatMoney(installment.amount.amount)}, ${when}`;
}
