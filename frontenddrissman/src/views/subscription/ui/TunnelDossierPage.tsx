import Link from "next/link";
import { redirect } from "next/navigation";
import { requiredDocuments } from "@/entities/enrollment";
import { getEnrollmentDocuments, getEnrollmentOr404 } from "@/entities/enrollment/server";
import { getOfferOrNull } from "@/entities/offer";
import { getQuoteOrNull } from "@/entities/quote/server";
import { getSiteOrNull } from "@/entities/site";
import { SubmitEnrollment } from "@/features/submit-enrollment";
import { ApiError } from "@/shared/api";
import { Alert, ButtonLink } from "@/shared/ui";
import { DocumentChecklist, documentsReady } from "@/widgets/document-checklist";
import { Recap } from "./Recap";
import { TunnelSteps } from "./TunnelSteps";
import styles from "./Tunnel.module.css";

export type TunnelStep = "cgv" | "pieces" | "soumission";

export const parseStep = (value: string | undefined): TunnelStep => (value === "pieces" || value === "soumission" ? value : "cgv");

/** Devis du dossier : un confort d'affichage, son absence ne bloque pas l'inscription. */
async function readQuote(quoteId: string) {
  try {
    return await getQuoteOrNull(quoteId);
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

/** Étapes « CGV », « Pièces » et « Soumission » d'un dossier en brouillon. */
export async function TunnelDossierPage({ enrollmentId, step }: { enrollmentId: string; step: TunnelStep }) {
  const enrollment = await getEnrollmentOr404(enrollmentId);
  if (enrollment.status !== "DRAFT") redirect(`/eleve/inscriptions/${enrollment.id}?soumis=1`);

  const [documents, quote] = await Promise.all([getEnrollmentDocuments(enrollment.id), readQuote(enrollment.quoteId)]);
  const required = requiredDocuments(documents);
  const offer = quote ? await getOfferOrNull(quote.offerId) : null;
  const site = await getSiteOrNull(enrollment.siteId);
  const ready = documentsReady(required, documents.documents);
  const href = (etape: TunnelStep) => `/souscrire/dossier/${enrollment.id}?etape=${etape}`;

  return (
    <main className={styles.tunnel}>
      <TunnelSteps current={step === "cgv" ? "CGV" : step === "pieces" ? "Pièces" : "Soumission"} />
      {enrollment.fileDecisionReason ? (
        <Alert variant="warning" title="Décision sur votre dossier">
          {enrollment.fileDecisionReason}
        </Alert>
      ) : null}

      <div className={styles.card}>
        {step === "cgv" ? (
          <>
            <h1>Conditions de l’offre</h1>
            {offer ? (
              <>
                <h2>Annulation</h2>
                <p>{offer.cancellationPolicy}</p>
                <h2>Remboursement</h2>
                <p>{offer.refundPolicy}</p>
              </>
            ) : (
              <p>Les conditions ne peuvent pas être affichées pour le moment. Demandez-les à l’auto-école avant de soumettre votre dossier.</p>
            )}
            <p>Vous les accepterez au moment de soumettre votre dossier.</p>
            <ButtonLink href={href("pieces")} variant="primary">
              Continuer
            </ButtonLink>
            {offer ? (
              <Link href={`/offres/${offer.id}`} className={styles.back}>
                Retour à l’offre
              </Link>
            ) : null}
          </>
        ) : null}

        {step === "pieces" ? (
          <>
            <h1>Mes pièces justificatives</h1>
            <DocumentChecklist enrollmentId={enrollment.id} required={required} documents={documents.documents} editable />
            {ready ? (
              <ButtonLink href={href("soumission")} variant="primary">
                Continuer
              </ButtonLink>
            ) : (
              <p>Déposez toutes les pièces demandées pour continuer.</p>
            )}
            <Link href={href("cgv")} className={styles.back}>
              Retour
            </Link>
          </>
        ) : null}

        {step === "soumission" ? (
          <>
            <Recap title="Récapitulatif de votre souscription" offer={offer} site={site} quote={quote} />
            <p>
              <Link href={href("cgv")}>Relire les conditions d’annulation et de remboursement</Link>
            </p>
            <SubmitEnrollment enrollmentId={enrollment.id} termsVersion={enrollment.offerVersionId} documentsReady={ready} terms={null} />
            <Link href={href("pieces")} className={styles.back}>
              Retour
            </Link>
          </>
        ) : null}
      </div>
    </main>
  );
}
