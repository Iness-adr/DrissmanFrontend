import { Check, Star } from "lucide-react";
import Image from "next/image";
import { DOCUMENT_LABELS } from "@/entities/offer";
import { formatCount, formatRating } from "@/entities/site";
import type { PublicOffer, PublicSite, Quote } from "@/shared/api";
import { formatDate, formatDuration, formatMoney } from "@/shared/lib";
import styles from "./Tunnel.module.css";

const rank = (value: number) => (value === 1 ? "1er versement" : `${value}e versement`);

export type RecapProps = {
  title: string;
  offer: PublicOffer | null;
  site: PublicSite | null;
  /** Une fois le devis établi, ses montants font foi : rien n'est recalculé. */
  quote: Quote | null;
  /** Détail des lignes du devis et date limite (étape « Devis »). */
  detailed?: boolean;
};

export function Recap({ title, offer, site, quote, detailed = false }: RecapProps) {
  const total = quote?.total ?? offer?.totalPrice;
  const facts = [
    quote ? `${formatDuration(quote.practicalMinutes)} de conduite` : null,
    quote ? `${formatDuration(quote.theoryMinutes)} de code` : null,
    offer ? `Validité : ${offer.validityMonths} mois` : null,
    offer?.requiredDocuments.length ? `Pièces : ${offer.requiredDocuments.map(type => DOCUMENT_LABELS[type]).join(", ")}` : null
  ].filter(fact => fact !== null);

  return (
    <section className={styles.recap} aria-labelledby="recap">
      <h1 id="recap">{title}</h1>
      <div className={styles.offer}>
        {offer?.photoUrl?.startsWith("/") ? (
          <div className={styles.photo}>
            <Image src={offer.photoUrl} alt="" fill sizes="(max-width: 40rem) 100vw, 16rem" />
          </div>
        ) : null}
        <div className={styles.about}>
          <p className={styles.name}>{offer?.name ?? "Votre formation"}</p>
          {site ? <p>{site.name}</p> : null}
          {site?.averageRating !== undefined ? (
            <p className={styles.rating}>
              <Star size={16} aria-hidden="true" focusable="false" />
              <span className="sr-only">Note :</span> {formatRating(site.averageRating)} ({formatCount(site.reviewCount ?? 0)} avis)
            </p>
          ) : null}
          <ul className={styles.facts}>
            {facts.map(fact => (
              <li key={fact}>
                <Check size={16} aria-hidden="true" focusable="false" />
                {fact}
              </li>
            ))}
          </ul>
        </div>
        {total ? <p className={styles.price}>{formatMoney(total.amount)}</p> : null}
      </div>

      {quote ? (
        <>
          {detailed ? (
            <dl className={styles.rows}>
              {quote.lines.map(line => (
                <div key={line.label}>
                  <dt>{line.label}</dt>
                  <dd>{formatMoney(line.amount.amount)}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <h2>Échéancier de paiement</h2>
          <dl className={styles.rows}>
            {quote.installments.map(installment => (
              <div key={installment.rank}>
                <dt>{rank(installment.rank)}</dt>
                <dd>
                  <strong>{formatMoney(installment.amount.amount)}</strong> {installment.dueDaysAfterSubmission === 0 ? "à la soumission" : `${installment.dueDaysAfterSubmission} jours après la soumission`}
                </dd>
              </div>
            ))}
          </dl>
          {detailed ? <p>Devis valable jusqu’au {formatDate(quote.validUntil)}.</p> : null}
        </>
      ) : null}
    </section>
  );
}
