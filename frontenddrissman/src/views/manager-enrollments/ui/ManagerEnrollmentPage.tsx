import Link from "next/link";
import { EnrollmentBadges } from "@/entities/enrollment";
import { getEnrollmentDocuments, getEnrollmentOr404 } from "@/entities/enrollment/server";
import { DOCUMENT_LABELS } from "@/entities/offer";
import { getAccount } from "@/entities/payment/server";
import { getActiveInstructors } from "@/entities/staff/server";
import { ActivateEnrollment } from "@/features/activate-enrollment";
import { AssignInstructor } from "@/features/assign-instructor";
import { DocumentViewer } from "@/features/view-document";
import { formatCalendarDate, formatMoney } from "@/shared/lib";
import { StatusBadge, dashboardStyles as styles } from "@/shared/ui";
import { latestByType } from "@/widgets/document-checklist";

export async function ManagerEnrollmentPage({ enrollmentId }: { enrollmentId: string }) {
  const enrollment = await getEnrollmentOr404(enrollmentId);
  const submitted = enrollment.status !== "DRAFT";
  const [documents, account, instructors] = await Promise.all([getEnrollmentDocuments(enrollment.id), submitted ? getAccount(enrollment.id) : null, getActiveInstructors(enrollment.siteId)]);
  return (
    <div className={styles.page}>
      <p>
        <Link href="/gerant/inscriptions">Retour aux inscriptions</Link>
      </p>
      <h1>Inscription de {enrollment.student.displayName}</h1>
      <p>Permis {enrollment.licenceCategory}</p>
      <EnrollmentBadges enrollment={enrollment} />

      <section className={styles.panel} aria-labelledby="pieces">
        <h2 id="pieces">Pièces</h2>
        <ul className={styles.stack}>
          {[...latestByType(documents.documents)].map(([type, document]) => (
            <li key={type} aria-label={DOCUMENT_LABELS[type]}>
              {DOCUMENT_LABELS[type]} <StatusBadge status={document.status} /> <DocumentViewer source={{ kind: "enrollment-document", id: document.id }} title={DOCUMENT_LABELS[type]} />
            </li>
          ))}
        </ul>
      </section>

      {account ? (
        <section className={styles.panel} aria-labelledby="echeances">
          <h2 id="echeances">Échéances</h2>
          <ul>
            {account.installments.map(installment => (
              <li key={installment.id}>
                Échéance {installment.rank} • {formatMoney(installment.amount.amount)} • {formatCalendarDate(installment.dueDate)} <StatusBadge status={installment.status} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={styles.panel} aria-labelledby="moniteur">
        <h2 id="moniteur">Moniteur</h2>
        <AssignInstructor enrollmentId={enrollment.id} current={enrollment.instructor?.id ?? ""} instructors={instructors.filter(item => item.categories.includes(enrollment.licenceCategory))} />
      </section>

      {enrollment.status === "SUBMITTED" ? (
        <section className={styles.panel} aria-labelledby="validation">
          <h2 id="validation">Validation de l’inscription</h2>
          <p>La validation demande un dossier complet et la première échéance payée.</p>
          <ActivateEnrollment enrollmentId={enrollment.id} />
        </section>
      ) : null}
    </div>
  );
}
