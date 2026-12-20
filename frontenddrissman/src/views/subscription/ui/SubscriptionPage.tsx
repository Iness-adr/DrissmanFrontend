import Link from "next/link";
import { getOfferOr404 } from "@/entities/offer";
import { isQuoteExpired, QuoteSummary } from "@/entities/quote";
import { getQuoteOrNull } from "@/entities/quote/server";
import { OpenEnrollment } from "@/features/open-enrollment";
import { RequestQuote } from "@/features/request-quote";
import { formatMoney } from "@/shared/lib";
import { Alert, pageStyles as styles } from "@/shared/ui";

/** Étape « devis » : de l'offre au dossier. Le devis est relu par son identifiant (sûr après rechargement). */
export async function SubscriptionPage({ offerId, quoteId }: { offerId: string; quoteId?: string | undefined }) {
  const offer = await getOfferOr404(offerId);
  const quote = quoteId ? await getQuoteOrNull(quoteId) : null;
  const usable = quote && quote.offerId === offer.id ? quote : null;
  const expired = usable ? isQuoteExpired(usable.validUntil) : false;

  return (
    <main className={styles.page}>
      <p>
        <Link href={`/offres/${offer.id}`}>Retour à l’offre</Link>
      </p>
      <h1>Souscrire : {offer.name}</h1>
      <p>
        Permis {offer.licenceCategory} • {formatMoney(offer.totalPrice.amount)}
      </p>

      {quoteId && !usable ? <Alert variant="warning">Ce devis est introuvable. Demandez-en un nouveau.</Alert> : null}

      {usable && !expired ? (
        <>
          <QuoteSummary quote={usable} />
          <OpenEnrollment quoteId={usable.id} offerId={offer.id} siteId={offer.siteId} />
        </>
      ) : (
        <section className={styles.panel} aria-labelledby="devis-demande">
          <h2 id="devis-demande">Obtenir mon devis</h2>
          {expired ? <Alert variant="warning">Votre devis a expiré. Demandez-en un nouveau pour continuer.</Alert> : <p>Le devis récapitule les montants et l’échéancier avant la création de votre dossier. Il ne vous engage pas.</p>}
          <RequestQuote offerId={offer.id} siteId={offer.siteId} />
        </section>
      )}
    </main>
  );
}
