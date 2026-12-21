import { BookOpen, Car, CircleDollarSign } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicOffer } from "@/shared/api";
import { formatDuration, formatMoney } from "@/shared/lib";
import { ButtonLink } from "@/shared/ui";
import styles from "./OfferCard.module.css";

/** Carte d'offre (maquettes 10 et 05). */
export function OfferCard({ offer, action }: { offer: PublicOffer; action?: ReactNode }) {
  return (
    <article className={styles.card}>
      <div className={styles.photo}>
        {offer.photoUrl?.startsWith("/") ? <Image src={offer.photoUrl} alt="" fill sizes="(max-width: 48rem) 100vw, 20rem" /> : null}
        {offer.popular ? <span className={styles.popular}>Populaire</span> : null}
      </div>
      <div className={styles.body}>
        <h3 className={styles.name}>
          <Link href={`/offres/${offer.id}`}>{offer.name}</Link>
        </h3>
        {offer.description ? <p className={styles.pitch}>{offer.description}</p> : null}
        <ul className={styles.facts}>
          <li>
            <BookOpen size={16} aria-hidden="true" focusable="false" />
            {formatDuration(offer.theoryMinutes)} de code
          </li>
          <li>
            <Car size={16} aria-hidden="true" focusable="false" />
            {formatDuration(offer.practicalMinutes)} de conduite
          </li>
          <li>
            <CircleDollarSign size={16} aria-hidden="true" focusable="false" />
            {offer.examFeeIncluded ? "Frais d’examen inclus" : `Frais d’examen en plus : ${formatMoney(offer.examFee.amount)}`}
          </li>
        </ul>
        <p className={styles.price}>{formatMoney(offer.totalPrice.amount)}</p>
        <ButtonLink href={`/souscrire/${offer.id}`} variant="primary">
          Souscrire cette offre
        </ButtonLink>
        {action}
      </div>
    </article>
  );
}
