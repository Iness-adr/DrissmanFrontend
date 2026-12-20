import Link from "next/link";
import { DOCUMENT_LABELS, getOfferOr404, installmentLabel } from "@/entities/offer";
import { getSiteOr404 } from "@/entities/site";
import { CompareBar, CompareButton } from "@/features/compare-offers";
import { getSiteUrl } from "@/shared/config";
import { formatDate, formatDuration, formatMoney } from "@/shared/lib";
import { ButtonLink, JsonLd, pageStyles as styles } from "@/shared/ui";

function Items({ id, title, items }: { id: string; title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section className={styles.panel} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <ul>
        {items.map(item => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export async function OfferDetailPage({ offerId }: { offerId: string }) {
  const offer = await getOfferOr404(offerId);
  const site = await getSiteOr404(offer.siteId);
  const baseUrl = getSiteUrl();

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
      <p>
        <Link href={`/sites/${site.id}`}>Retour à {site.name}</Link>
      </p>
      <h1>{offer.name}</h1>
      <p>
        Permis {offer.licenceCategory}
        {offer.minimumAge !== undefined ? ` • à partir de ${offer.minimumAge} ans` : ""}
      </p>

      <section className={styles.panel} aria-labelledby="prix">
        <h2 id="prix">Prix</h2>
        <p className={styles.price}>{formatMoney(offer.totalPrice.amount)}</p>
        <p>Formation : {formatMoney(offer.trainingPrice.amount)}</p>
        <p>
          Frais d’examen : {formatMoney(offer.examFee.amount)} ({offer.examFeeIncluded ? "inclus" : "à prévoir en plus"})
        </p>
        <p>
          Code : {formatDuration(offer.theoryMinutes)} • Conduite : {formatDuration(offer.practicalMinutes)}
        </p>
        <p>Offre valable jusqu’au {formatDate(offer.validUntil)}</p>
        <ButtonLink href={`/souscrire/${offer.id}`} variant="primary">
          Souscrire à cette offre
        </ButtonLink>
        <CompareButton offerId={offer.id} offerName={offer.name} />
      </section>

      <Items id="inclus" title="Prestations incluses" items={offer.includedServices} />
      <Items id="exclus" title="Non compris" items={offer.excludedServices} />
      <Items id="pieces" title="Pièces à prévoir" items={offer.requiredDocuments.map(type => DOCUMENT_LABELS[type])} />
      <Items id="echeances" title="Paiement" items={offer.installments.map(installmentLabel)} />

      <section className={styles.panel} aria-labelledby="conditions">
        <h2 id="conditions">Conditions</h2>
        <p>Annulation : {offer.cancellationPolicy}</p>
        <p>Remboursement : {offer.refundPolicy}</p>
      </section>
      <CompareBar />
    </main>
  );
}
