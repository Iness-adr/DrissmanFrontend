import Link from "next/link";
import type { ReactNode } from "react";
import { DOCUMENT_LABELS, getComparison, installmentLabel, OfferColumn } from "@/entities/offer";
import { CompareBar, RemoveFromComparison, SyncSelection } from "@/features/compare-offers";
import type { PublicOffer } from "@/shared/api";
import { formatDate, formatDuration, formatMoney } from "@/shared/lib";
import { cx } from "@/shared/lib";
import { ButtonLink, EmptyState, pageStyles as styles } from "@/shared/ui";
import local from "./OfferComparisonPage.module.css";

const list = (items: string[]): ReactNode =>
  items.length === 0 ? (
    "—"
  ) : (
    <ul>
      {items.map(item => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );

const ROWS: [string, (offer: PublicOffer) => ReactNode][] = [
  ["Permis", offer => offer.licenceCategory],
  ["Prix à la souscription", offer => formatMoney(offer.totalPrice.amount)],
  ["Frais d’examen", offer => `${formatMoney(offer.examFee.amount)} (${offer.examFeeIncluded ? "inclus" : "en plus"})`],
  ["Code", offer => formatDuration(offer.theoryMinutes)],
  ["Conduite", offer => formatDuration(offer.practicalMinutes)],
  ["Âge minimum", offer => (offer.minimumAge !== undefined ? `${offer.minimumAge} ans` : "—")],
  ["Inclus", offer => list(offer.includedServices)],
  ["Non compris", offer => list(offer.excludedServices)],
  ["Pièces à prévoir", offer => list(offer.requiredDocuments.map(type => DOCUMENT_LABELS[type]))],
  ["Paiement", offer => list(offer.installments.map(installmentLabel))],
  ["Annulation", offer => offer.cancellationPolicy],
  ["Remboursement", offer => offer.refundPolicy],
  ["Valable jusqu’au", offer => formatDate(offer.validUntil)]
];

export async function OfferComparisonPage({ offerIds }: { offerIds: string[] }) {
  const offers = await getComparison(offerIds);

  return (
    <main className={cx(styles.page, local.compare)}>
      <h1>Comparateur d’offres</h1>
      {offers === null ? (
        <EmptyState
          title="Offre indisponible"
          description="L’une des offres n’est plus publiée."
          action={<Link href="/comparateur">Recommencer la comparaison</Link>}
        />
      ) : offers.length === 0 ? (
        <>
          <EmptyState
            title="Aucune offre à comparer"
            description="Ajoutez jusqu’à trois offres depuis la fiche d’une auto-école."
            action={<Link href="/sites">Chercher une auto-école</Link>}
          />
          <CompareBar />
        </>
      ) : (
        <>
          <SyncSelection offerIds={offerIds} />
          <ul className={styles.grid}>
            {offers.map(offer => (
              <li key={offer.id}>
                <OfferColumn offer={offer}>
                  <ButtonLink href={`/offres/${offer.id}`} variant="tertiary" aria-label={`Sélectionner : ${offer.name}`}>
                    Sélectionner
                  </ButtonLink>
                </OfferColumn>
              </li>
            ))}
          </ul>
          {offers.length > 1 ? <p className={local.hint}>Faites défiler le tableau de côté pour comparer les offres.</p> : null}
          <div className={cx(styles.scroll, local.region)} role="region" aria-label="Tableau comparatif" tabIndex={0}>
            <table className={styles.table}>
              <caption className="sr-only">Comparaison des offres sélectionnées</caption>
              <thead>
                <tr>
                  <th scope="col">Critère</th>
                  {offers.map(offer => (
                    <th key={offer.id} scope="col">
                      <Link href={`/offres/${offer.id}`}>{offer.name}</Link>
                      <br />
                      <RemoveFromComparison offerId={offer.id} offerIds={offerIds} offerName={offer.name} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map(([label, render]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {offers.map(offer => (
                      <td key={offer.id}>{render(offer)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <aside className={styles.panel}>
            <h2>Bon à savoir</h2>
            <p>Les prix affichés sont ceux dus à la souscription. Les frais d’examen non inclus s’ajoutent au prix.</p>
          </aside>
        </>
      )}
    </main>
  );
}
