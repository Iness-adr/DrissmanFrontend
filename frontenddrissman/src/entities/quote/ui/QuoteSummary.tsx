import type { Quote } from "@/shared/api";
import { formatDate, formatDuration, formatMoney } from "@/shared/lib";
import { installmentText } from "../model/installments";
import styles from "./QuoteSummary.module.css";

/** Devis : lignes, total, échéancier prévu et date limite. Les montants viennent du devis, jamais recalculés. */
export function QuoteSummary({ quote }: { quote: Quote }) {
  return (
    <section className={styles.summary} aria-labelledby="devis">
      <h2 id="devis">Récapitulatif de votre devis</h2>
      <ul className={styles.lines}>
        {quote.lines.map(line => (
          <li key={line.label}>
            <span>{line.label}</span>
            <span>{formatMoney(line.amount.amount)}</span>
          </li>
        ))}
      </ul>
      <p className={styles.total}>
        <span>Total</span>
        <span>{formatMoney(quote.total.amount)}</span>
      </p>
      <p>
        Code : {formatDuration(quote.theoryMinutes)} • Conduite : {formatDuration(quote.practicalMinutes)}
      </p>
      <h3>Échéancier prévu</h3>
      <ol>
        {quote.installments.map(installment => (
          <li key={installment.rank}>{installmentText(installment)}</li>
        ))}
      </ol>
      <p>Devis valable jusqu’au {formatDate(quote.validUntil)}.</p>
    </section>
  );
}
