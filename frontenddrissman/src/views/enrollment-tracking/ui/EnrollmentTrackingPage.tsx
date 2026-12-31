import { ContractSummary } from "@/entities/contract";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getEnrollmentContract } from "@/entities/contract/server";
import { currentStep, ENROLLMENT_STEPS, EnrollmentBadges, requiredDocuments } from "@/entities/enrollment";
import { getEnrollmentDocuments, getEnrollmentOr404 } from "@/entities/enrollment/server";
import { isExamEligible } from "@/entities/evaluation/server";
import { RefundState } from "@/entities/payment";
import { getAccount, getRecentPayments } from "@/entities/payment/server";
import { completionPercent, QuotaGauge } from "@/entities/quota";
import { getEnrollmentQuotas } from "@/entities/quota/server";
import { isDevUiEnabled } from "@/shared/config";
import { ApiError } from "@/shared/api";
import { cx, formatDate } from "@/shared/lib";
import { Alert, ProgressRing, Stepper, pageStyles as styles } from "@/shared/ui";
import { DocumentChecklist, documentsReady } from "@/widgets/document-checklist";
import { PaymentSchedule } from "@/widgets/payment-schedule";
import local from "./EnrollmentTrackingPage.module.css";

/** Contrat et minutes sont des blocs d'information : leur échec ne doit pas masquer le dossier. */
async function tolerant<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

export async function EnrollmentTrackingPage({ enrollmentId, returnedFromPayment, justSubmitted = false }: { enrollmentId: string; returnedFromPayment: boolean; justSubmitted?: boolean }) {
  const enrollment = await getEnrollmentOr404(enrollmentId);
  const documents = await getEnrollmentDocuments(enrollment.id);
  const required = requiredDocuments(documents);
  // Un brouillon se termine dans le tunnel, à l'étape qui reste à faire.
  if (enrollment.status === "DRAFT") redirect(`/souscrire/dossier/${enrollment.id}?etape=${documentsReady(required, documents.documents) ? "soumission" : "pieces"}`);
  const active = enrollment.status === "ACTIVE";
  const refused = enrollment.status === "REFUSED";
  const [account, payments, contract, quotas, eligible] = await Promise.all([
    getAccount(enrollment.id),
    getRecentPayments(enrollment.id),
    tolerant(getEnrollmentContract(enrollment.id)),
    active ? tolerant(getEnrollmentQuotas(enrollment.id)) : null,
    active ? tolerant(isExamEligible(enrollment.id)) : null
  ]);
  const done = (balance: { purchasedMinutes: number; completedMinutes: number } | undefined) => balance !== undefined && balance.completedMinutes >= balance.purchasedMinutes;
  // Parcours de la maquette : la première étape non terminée est celle en cours.
  const journey = [active, done(quotas?.theory), done(quotas?.practice), eligible === true];
  const reached = journey.includes(false) ? journey.indexOf(false) : journey.length;
  const hasPaid = payments.some(payment => payment.status === "SUCCEEDED");
  const refunds = payments.filter(payment => payment.refund);
  const editable = enrollment.fileStatus === "INCOMPLETE";

  return (
    <div className={cx(styles.page, local.tracking)}>
      <h1>Mon inscription • Permis {enrollment.licenceCategory}</h1>
      <EnrollmentBadges enrollment={enrollment} />
      {active ? (
        <section className={styles.panel} aria-labelledby="parcours">
          <h2 id="parcours">Mon parcours de formation</h2>
          <Stepper horizontal label="Parcours de formation" steps={["Dossier accepté", "Cours de code", "Séances de conduite", "Prêt pour l’examen"].map(label => ({ label }))} current={reached} />
        </section>
      ) : refused ? null : (
        <Stepper horizontal label="Étapes de l’inscription" steps={[...ENROLLMENT_STEPS]} current={currentStep(enrollment, hasPaid)} />
      )}

      {justSubmitted ? <Alert variant="success">Votre dossier est soumis. Vous pouvez régler votre premier versement ci-dessous.</Alert> : null}
      {returnedFromPayment ? <Alert variant="info">Le retour depuis la page de paiement ne confirme rien en lui-même : votre échéance passe à « Payé » dès que la confirmation nous parvient.</Alert> : null}
      {enrollment.status === "ACTIVE" ? <Alert variant="success">Votre inscription est active{enrollment.activatedAt ? ` depuis le ${formatDate(enrollment.activatedAt)}` : ""}.</Alert> : null}
      {enrollment.fileDecisionReason ? <Alert variant="warning" title={refused ? "Votre inscription est refusée" : "Décision sur votre dossier"}>{enrollment.fileDecisionReason}</Alert> : null}
      {refunds.length > 0 ? (
        <section className={styles.panel} aria-labelledby="remboursement">
          <h2 id="remboursement">Remboursement</h2>
          {refunds.map(payment => (
            <RefundState key={payment.id} payment={payment} />
          ))}
          <p>
            <Link href={`/eleve/paiements?inscription=${enrollment.id}`}>Voir mes paiements</Link>
          </p>
        </section>
      ) : null}

      <div className={local.columns}>
      <section className={styles.panel} aria-labelledby="pieces-titre">
        <h2 id="pieces-titre">Mes pièces</h2>
        <DocumentChecklist enrollmentId={enrollment.id} required={required} documents={documents.documents} editable={editable} />
      </section>

      {quotas ? (
        <section className={styles.panel} aria-labelledby="minutes">
          <h2 id="minutes">Mes minutes</h2>
          <ProgressRing value={completionPercent(quotas.theory, quotas.practice)} label="Heures effectuées" />
          <QuotaGauge label="Code" balance={quotas.theory} />
          <QuotaGauge label="Conduite" balance={quotas.practice} />
        </section>
      ) : null}

      </div>

      {contract ? (
        <section className={styles.panel} aria-labelledby="contrat">
          <h2 id="contrat">Mon contrat</h2>
          <ContractSummary contract={contract} />
        </section>
      ) : null}

      {account && !refused ? (
        <section className={styles.panel} aria-labelledby="echeancier">
          <h2 id="echeancier">Mon échéancier</h2>
          <PaymentSchedule enrollmentId={enrollment.id} account={account} payments={payments} payable={enrollment.status === "SUBMITTED" || enrollment.status === "ACTIVE"} showLastOutcome={returnedFromPayment} allowLocalRedirect={isDevUiEnabled()} />
        </section>
      ) : null}
    </div>
  );
}
