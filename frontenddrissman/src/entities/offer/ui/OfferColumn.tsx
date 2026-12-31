import { Check } from "lucide-react";
import type { ReactNode } from "react";
import type { PublicOffer } from "@/shared/api";
import { cx, formatDuration, formatMoney } from "@/shared/lib";
import styles from "./OfferColumn.module.css";

/** Colonne du comparateur (maquette 05) : nom, grand prix, points clés. */
export function OfferColumn({ offer, children }: { offer: PublicOffer; children: ReactNode }) {
  const points = [
    `${formatDuration(offer.practicalMinutes)} de conduite`,
    `Formation : ${formatMoney(offer.trainingPrice.amount)}`,
    `Frais d’examen : ${formatMoney(offer.examFee.amount)}`,
    ...(offer.validityMonths ? [`Validité : ${offer.validityMonths} mois`] : [])
  ];
  return (
    <article className={cx(styles.column, offer.popular && styles.featured)}>
      {offer.popular ? <span className={styles.popular}>Populaire</span> : null}
      <h3>{offer.name}</h3>
      <p className={styles.price}>{formatMoney(offer.totalPrice.amount)}</p>
      <ul>
        {points.map(point => (
          <li key={point}>
            <Check size={14} aria-hidden="true" focusable="false" />
            {point}
          </li>
        ))}
      </ul>
      <div className={styles.actions}>{children}</div>
    </article>
  );
}
