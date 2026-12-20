import { ContractSummary } from "@/entities/contract";
import { getEnrollmentContract } from "@/entities/contract/server";
import { currentStep, ENROLLMENT_STEPS, EnrollmentBadges } from "@/entities/enrollment";
import { getEnrollmentDocuments, getEnrollmentOr404, getRequiredDocuments } from "@/entities/enrollment/server";
import { getOfferOr404 } from "@/entities/offer";
import { getAccount, getRecentPayments } from "@/entities/payment/server";
import { getQuoteOrNull } from "@/entities/quote/server";
import { QuotaGauge } from "@/entities/quota";
import { getEnrollmentQuotas } from "@/entities/quota/server";
import { SubmitEnrollment } from "@/features/submit-enrollment";
import { isDevUiEnabled } from "@/shared/config";
import { ApiError, type DocumentType, type Enrollment, type EnrollmentDocuments } from "@/shared/api";
import { formatDate } from "@/shared/lib";
import { Alert, Stepper, pageStyles as styles } from "@/shared/ui";
import { DocumentChecklist, latestByType } from "@/widgets/document-checklist";
import { PaymentSchedule } from "@/widgets/payment-schedule";

/** Toutes les pièces exigées sont déposées et aucune n'est refusée ou expirée. */
export function documentsReady(required: DocumentType[], documents: EnrollmentDocuments["documents"]): boolean {
  const latest = latestByType(documents);
  return required.every(type => {
    const document = latest.get(type);
    return document !== undefined && document.status !== "REFUSED" && document.status !== "EXPIRED";
  });
}

/** Contrat et minutes sont des blocs d'information : leur échec ne doit pas masquer le dossier. */
async function tolerant<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

async function readTerms(enrollment: Enrollment) {
  try {
    const quote = await getQuoteOrNull(enrollment.quoteId);
    if (!quote) return null;
    const offer = await getOfferOr404(quote.offerId);
    return { cancellationPolicy: offer.cancellationPolicy, refundPolicy: offer.refundPolicy };
  } catch (error) {
    // Les conditions sont un confort d'affichage : leur absence ne bloque pas le dossier.
    if (error instanceof ApiError) return null;
    throw error;
  }
}

export async function EnrollmentTrackingPage({ enrollmentId, returnedFromPayment }: { enrollmentId: string; returnedFromPayment: boolean }) {
  const enrollment = await getEnrollmentOr404(enrollmentId);
  const [required, documents] = await Promise.all([getRequiredDocuments(enrollment.licenceCategory), getEnrollmentDocuments(enrollment.id)]);
  const draft = enrollment.status === "DRAFT";
  const active = enrollment.status === "ACTIVE";
  const [account, payments, terms, contract, quotas] = await Promise.all([
    draft ? null : getAccount(enrollment.id),
    draft ? [] : getRecentPayments(enrollment.id),
    draft ? readTerms(enrollment) : null,
    draft ? null : tolerant(getEnrollmentContract(enrollment.id)),
    active ? tolerant(getEnrollmentQuotas(enrollment.id)) : null
  ]);
  const hasPaid = payments.some(payment => payment.status === "SUCCEEDED");
  const editable = draft || enrollment.fileStatus === "INCOMPLETE";

  return (
    <div className={styles.page}>
      <h1>Mon inscription • Permis {enrollment.licenceCategory}</h1>
      <EnrollmentBadges enrollment={enrollment} />
      <Stepper label="Étapes de l’inscription" steps={[...ENROLLMENT_STEPS]} current={currentStep(enrollment, hasPaid)} />

      {returnedFromPayment ? <Alert variant="info">Le retour depuis la page de paiement ne confirme rien en lui-même : votre échéance passe à « Payé » dès que la confirmation nous parvient.</Alert> : null}
      {enrollment.status === "ACTIVE" ? <Alert variant="success">Votre inscription est active{enrollment.activatedAt ? ` depuis le ${formatDate(enrollment.activatedAt)}` : ""}.</Alert> : null}
      {enrollment.fileDecisionReason ? <Alert variant="warning" title="Décision sur votre dossier">{enrollment.fileDecisionReason}</Alert> : null}

      <section className={styles.panel} aria-labelledby="pieces-titre">
        <h2 id="pieces-titre">Mes pièces</h2>
        <DocumentChecklist enrollmentId={enrollment.id} required={required} documents={documents.documents} editable={editable} />
      </section>

      {draft ? (
        <section className={styles.panel}>
          <SubmitEnrollment enrollmentId={enrollment.id} termsVersion={enrollment.offerVersionId} documentsReady={documentsReady(required, documents.documents)} terms={terms} />
        </section>
      ) : null}

      {quotas ? (
        <section className={styles.panel} aria-labelledby="minutes">
          <h2 id="minutes">Mes minutes</h2>
          <QuotaGauge label="Code" balance={quotas.theory} />
          <QuotaGauge label="Conduite" balance={quotas.practice} />
        </section>
      ) : null}

      {contract ? (
        <section className={styles.panel} aria-labelledby="contrat">
          <h2 id="contrat">Mon contrat</h2>
          <ContractSummary contract={contract} />
        </section>
      ) : null}

      {account ? (
        <section className={styles.panel} aria-labelledby="echeancier">
          <h2 id="echeancier">Mon échéancier</h2>
          <PaymentSchedule enrollmentId={enrollment.id} account={account} payments={payments} payable={enrollment.status === "SUBMITTED" || enrollment.status === "ACTIVE"} showLastOutcome={returnedFromPayment} allowLocalRedirect={isDevUiEnabled()} />
        </section>
      ) : null}
    </div>
  );
}
