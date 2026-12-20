import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicOffer } from "@/shared/api";
import { formatDuration, formatMoney } from "@/shared/lib";
import { Card } from "@/shared/ui";
import styles from "./OfferCard.module.css";

export function OfferCard({ offer, action }: { offer: PublicOffer; action?: ReactNode }) {
  return (
    <Card as="article" className={styles.card}>
      <h3 className={styles.name}>
        <Link href={`/offres/${offer.id}`}>{offer.name}</Link>
      </h3>
      <p>Permis {offer.licenceCategory}</p>
      <p className={styles.price}>{formatMoney(offer.totalPrice.amount)}</p>
      <p>
        {offer.examFeeIncluded ? "Frais d’examen inclus" : `Frais d’examen en plus : ${formatMoney(offer.examFee.amount)}`}
      </p>
      <p>
        Code : {formatDuration(offer.theoryMinutes)} • Conduite : {formatDuration(offer.practicalMinutes)}
      </p>
      {action}
    </Card>
  );
}
