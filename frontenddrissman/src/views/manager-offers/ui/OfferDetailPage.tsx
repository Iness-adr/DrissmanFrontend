import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getBaseDocuments, getOfferVersions, getOfferWithEtag } from "@/entities/catalog/server";
import { ChangeOfferStatus } from "@/features/change-offer-status";
import { EditOffer } from "@/features/edit-offer";
import { ApiError } from "@/shared/api";
import { formatDate, formatMoney } from "@/shared/lib";
import { StatusBadge, dashboardStyles as styles } from "@/shared/ui";

export async function OfferDetailPage({ offerId }: { offerId: string }) {
  if (!z.guid().safeParse(offerId).success) notFound();
  const { data: offer, etag } = await getOfferWithEtag(offerId).catch((error: unknown) => {
    if (error instanceof ApiError && (error.kind === "not-found" || error.kind === "forbidden")) notFound();
    throw error;
  });
  const [versions, base] = await Promise.all([getOfferVersions(offer.id), getBaseDocuments()]);
  return (
    <div className={styles.page}>
      <p>
        <Link href="/gerant/offres">Retour aux offres</Link>
      </p>
      <h1>{offer.name}</h1>
      <StatusBadge status={offer.status} />
      <p>
        Formation : {formatMoney(offer.trainingPrice.amount)} • Frais d’examen : {formatMoney(offer.examFee.amount)} • Prix total : {formatMoney(offer.totalPrice.amount)}
      </p>
      <ChangeOfferStatus offer={offer} />
      {offer.status === "PUBLISHED" ? (
        <p>Une offre publiée ne se modifie pas. Retirez-la pour créer une nouvelle version.</p>
      ) : (
        // La clé réinitialise le formulaire quand la version lue change (après un 412).
        <EditOffer key={etag ?? offer.versionId} offer={offer} etag={etag} baseDocuments={base.current} />
      )}
      <section aria-labelledby="versions" className={styles.panel}>
        <h2 id="versions">Versions</h2>
        <ul>
          {versions.map(version => (
            <li key={version.versionId}>
              Version {version.versionNumber} • {formatMoney(version.totalPrice.amount)} • valable du {formatDate(version.validFrom)} au {formatDate(version.validUntil)}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
