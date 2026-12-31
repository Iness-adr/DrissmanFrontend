import Link from "next/link";
import { requiredDocuments } from "@/entities/enrollment";
import { getEnrollmentDocuments, getMyEnrollments } from "@/entities/enrollment/server";
import { DOCUMENT_LABELS } from "@/entities/offer";
import { dashboardStyles as styles, StatusBadge } from "@/shared/ui";
import { latestByType } from "@/widgets/document-checklist";

/** Pièces de chaque inscription et leur état. Le dépôt et le remplacement se font dans le dossier concerné. */
export async function EnrollmentDocuments() {
  const enrollments = (await getMyEnrollments(0)).items;
  if (enrollments.length === 0) return <p>Vos pièces apparaîtront ici après votre première inscription.</p>;
  const files = await Promise.all(
    enrollments.map(async enrollment => {
      const deposited = await getEnrollmentDocuments(enrollment.id);
      return { enrollment, required: requiredDocuments(deposited), latest: latestByType(deposited.documents) };
    })
  );
  return files.map(({ enrollment, required, latest }) => (
    <div key={enrollment.id}>
      <h3>{enrollment.offerName ?? `Permis ${enrollment.licenceCategory}`}</h3>
      <ul className={styles.rows}>
        {required.map(type => {
          const document = latest.get(type);
          return (
            <li key={type}>
              <span>{DOCUMENT_LABELS[type]}</span>
              {document ? <StatusBadge status={document.status} /> : <span>Non déposée</span>}
            </li>
          );
        })}
      </ul>
      <p>
        <Link href={`/eleve/inscriptions/${enrollment.id}`}>
          Ouvrir le dossier<span className="sr-only"> : {enrollment.offerName ?? `permis ${enrollment.licenceCategory}`}</span>
        </Link>
      </p>
    </div>
  ));
}
