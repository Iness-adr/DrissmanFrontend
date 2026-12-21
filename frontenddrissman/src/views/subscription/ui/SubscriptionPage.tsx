import Link from "next/link";
import { getOfferOr404 } from "@/entities/offer";
import { isQuoteExpired } from "@/entities/quote";
import { getQuoteOrNull } from "@/entities/quote/server";
import { getSiteOrNull } from "@/entities/site";
import { OpenEnrollment } from "@/features/open-enrollment";
import { RequestQuote } from "@/features/request-quote";
import { Alert } from "@/shared/ui";
import { Recap } from "./Recap";
import { TunnelSteps } from "./TunnelSteps";
import styles from "./Tunnel.module.css";

/** Étape « Devis » : de l'offre au dossier. Le devis est relu par son identifiant (sûr après rechargement). */
export async function SubscriptionPage({ offerId, quoteId }: { offerId: string; quoteId?: string | undefined }) {
  const offer = await getOfferOr404(offerId);
  const [quote, site] = await Promise.all([quoteId ? getQuoteOrNull(quoteId) : null, getSiteOrNull(offer.siteId)]);
  const matching = quote && quote.offerId === offer.id ? quote : null;
  const expired = matching ? isQuoteExpired(matching.validUntil) : false;
  const usable = expired ? null : matching;

  return (
    <main className={styles.tunnel}>
      <TunnelSteps current="Devis" />
      {quoteId && !matching ? <Alert variant="warning">Ce devis est introuvable. Demandez-en un nouveau.</Alert> : null}
      {expired ? <Alert variant="warning">Votre devis a expiré. Demandez-en un nouveau pour continuer.</Alert> : null}
      <div className={styles.card}>
        <Recap title={usable ? "Récapitulatif de votre devis" : "Obtenir mon devis"} offer={offer} site={site} quote={usable} detailed />
        <div className={styles.action}>
          {usable ? (
            <OpenEnrollment quoteId={usable.id} offerId={offer.id} siteId={offer.siteId} />
          ) : (
            <>
              <p>Le devis récapitule les montants et l’échéancier avant la création de votre dossier. Il ne vous engage pas.</p>
              <RequestQuote offerId={offer.id} siteId={offer.siteId} />
            </>
          )}
        </div>
        <Link href={`/offres/${offer.id}`} className={styles.back}>
          Retour à l’offre
        </Link>
      </div>
    </main>
  );
}
