import { ArrowLeft, Check, Scale } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { DOCUMENT_LABELS, getOfferOr404, getSiteOffers, installmentLabel, OfferColumn } from "@/entities/offer";
import { getSiteOr404 } from "@/entities/site";
import { CompareBar, CompareButton } from "@/features/compare-offers";
import { getSiteUrl } from "@/shared/config";
import { formatDate, formatDuration, formatMoney } from "@/shared/lib";
import { ButtonLink, JsonLd } from "@/shared/ui";
import styles from "./OfferDetailPage.module.css";

function Items({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3>{title}</h3>
      <ul>
        {items.map(item => (
          <li key={item}>
            <Check size={14} aria-hidden="true" focusable="false" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Détail d'une offre, avec le comparateur à droite (maquette 05, en bas à droite). */
export async function OfferDetailPage({ offerId }: { offerId: string }) {
  const offer = await getOfferOr404(offerId);
  const site = await getSiteOr404(offer.siteId);
  const same = (await getSiteOffers(site.id, 0)).items.filter(item => item.licenceCategory === offer.licenceCategory).slice(0, 3);
  const baseUrl = getSiteUrl();
  const pills = [
    `${formatDuration(offer.theoryMinutes)} de code`,
    `${formatDuration(offer.practicalMinutes)} de conduite`,
    `Frais d’examen : ${formatMoney(offer.examFee.amount)}${offer.examFeeIncluded ? " inclus" : " à prévoir en plus"}`,
    ...(offer.validityMonths ? [`Validité : ${offer.validityMonths} mois`] : [])
  ];

  return (
    <main className={styles.page}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Offer",
          name: offer.name,
          ...(baseUrl ? { url: `${baseUrl}/offres/${offer.id}` } : {}),
          price: offer.totalPrice.amount,
          priceCurrency: offer.totalPrice.currency,
          priceValidUntil: offer.validUntil,
          offeredBy: { "@type": "DrivingSchool", name: site.name }
        }}
      />
      <Link href={`/sites/${site.id}/offres`} className={styles.back}>
        <ArrowLeft size={18} aria-hidden="true" focusable="false" />
        Retour aux offres
      </Link>
      <div className={styles.columns}>
        <div>
          <h1>Détail de l’offre</h1>
          <section className={styles.card} aria-labelledby="offre">
            <div className={styles.head}>
              <div className={styles.photo}>{offer.photoUrl?.startsWith("/") ? <Image src={offer.photoUrl} alt="" fill priority sizes="(max-width: 48rem) 100vw, 20rem" /> : null}</div>
              <div className={styles.summary}>
                <h2 id="offre">{offer.name}</h2>
                <p>
                  {site.name} • Permis {offer.licenceCategory}
                </p>
                {offer.description ? <p>{offer.description}</p> : null}
                <p className={styles.price}>{formatMoney(offer.totalPrice.amount)}</p>
                <p>Formation : {formatMoney(offer.trainingPrice.amount)}</p>
                <ul className={styles.pills}>
                  {pills.map(pill => (
                    <li key={pill}>{pill}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className={styles.details}>
              <Items title="Prestations incluses" items={offer.includedServices} />
              <Items title="À prévoir" items={offer.requiredDocuments.map(type => DOCUMENT_LABELS[type])} />
              <Items
                title="Conditions"
                items={[
                  ...(offer.minimumAge !== undefined ? [`Âge minimum : ${offer.minimumAge} ans`] : []),
                  `Annulation : ${offer.cancellationPolicy}`,
                  `Remboursement : ${offer.refundPolicy}`,
                  `Offre valable jusqu’au ${formatDate(offer.validUntil)}`
                ]}
              />
              <Items title="Non compris" items={offer.excludedServices} />
              <Items title="Paiement" items={offer.installments.map(installmentLabel)} />
            </div>
            <ButtonLink href={`/souscrire/${offer.id}`} variant="primary">
              Souscrire cette offre
            </ButtonLink>
            <CompareButton offerId={offer.id} offerName={offer.name} />
          </section>
        </div>
        <aside aria-labelledby="comparer">
          <h2 id="comparer" className={styles.compareTitle}>
            <Scale size={22} aria-hidden="true" focusable="false" />
            Comparateur d’offres
          </h2>
          <ul className={styles.compare}>
            {same.map(item => (
              <li key={item.id}>
                <OfferColumn offer={item}>
                  <ButtonLink href={`/offres/${item.id}`} variant="tertiary" aria-current={item.id === offer.id ? "page" : undefined} aria-label={`${item.id === offer.id ? "Sélectionnée" : "Sélectionner"} : ${item.name}`}>
                    {item.id === offer.id ? "Sélectionnée" : "Sélectionner"}
                  </ButtonLink>
                </OfferColumn>
              </li>
            ))}
          </ul>
        </aside>
      </div>
      <CompareBar />
    </main>
  );
}
