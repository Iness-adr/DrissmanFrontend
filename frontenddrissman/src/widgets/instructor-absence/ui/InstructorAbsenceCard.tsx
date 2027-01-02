import Link from "next/link";
import { DecideInstructorAbsence } from "@/features/decide-instructor-absence";
import { CancelUnavailability } from "@/features/declare-unavailability";
import { JustifyInstructorAbsence } from "@/features/justify-instructor-absence";
import { DocumentViewer } from "@/features/view-document";
import type { InstructorAbsence } from "@/shared/api";
import { formatDateTime, formatSlot } from "@/shared/lib";
import { StatusBadge, dashboardStyles as styles } from "@/shared/ui";

/** Une absence de moniteur, sa décision et les séances qu'elle touche. Le gérant décide et réorganise ; le moniteur suit sa demande. */
export function InstructorAbsenceCard({ absence, viewer }: { absence: InstructorAbsence; viewer: "manager" | "instructor" }) {
  const manager = viewer === "manager";
  const byManager = absence.declaredBy.id !== absence.instructor.id;
  const about = `${absence.instructor.displayName}, ${formatSlot(absence)}`;
  const open = absence.status === "PENDING" || absence.status === "ACCEPTED";
  return (
    <article className={`${styles.panel} ${styles.stack}`} aria-label={about}>
      <header className={styles.head}>
        <h3 className={styles.subtitle}>{manager ? absence.instructor.displayName : formatSlot(absence)}</h3>
        <StatusBadge status={absence.status} />
      </header>
      {manager ? <p>{formatSlot(absence)}</p> : null}
      <p>Motif : {absence.reason}</p>
      <p>
        {byManager ? "Déclarée par" : "Demandée par"} {absence.declaredBy.displayName} le {formatDateTime(absence.declaredAt)}
      </p>
      {absence.decidedBy && absence.decidedAt ? (
        <p>
          {absence.status === "REFUSED" ? "Refusée" : "Acceptée"} par {absence.decidedBy.displayName} le {formatDateTime(absence.decidedAt)}
          {absence.decisionReason ? ` : ${absence.decisionReason}` : ""}
        </p>
      ) : null}
      {absence.cancelledBy && absence.cancelledAt ? (
        <p>
          Annulée par {absence.cancelledBy.displayName} le {formatDateTime(absence.cancelledAt)}
        </p>
      ) : null}
      {absence.justificationProvided ? <DocumentViewer source={{ kind: "instructor-justification", id: absence.id }} title={`Justificatif de ${absence.instructor.displayName}`} /> : manager ? <p>Aucun justificatif joint.</p> : null}
      {!manager && !absence.justificationProvided && open && !byManager ? <JustifyInstructorAbsence instructorAbsenceId={absence.id} label={`Justificatif, si nécessaire (absence du ${formatSlot(absence)})`} /> : null}
      {open && manager ? (
        absence.impactedLessons.length > 0 ? (
          <div>
            <p>
              <strong>{absence.status === "ACCEPTED" ? "Séances à réorganiser" : "Séances touchées si vous acceptez"}</strong>
            </p>
            <ul>
              {absence.impactedLessons.map(lesson => (
                <li key={lesson.id}>
                  <Link href={`/gerant/planning/${lesson.id}`}>
                    {lesson.student.displayName}, {formatSlot(lesson)}
                  </Link>
                </li>
              ))}
            </ul>
            <p>Ouvrez une séance pour la confier à un autre moniteur, la déplacer ou l’annuler.</p>
          </div>
        ) : (
          <p>Aucune séance touchée.</p>
        )
      ) : null}
      {open && !manager && absence.impactedLessons.length > 0 ? <p>Séances planifiées sur cette période : {absence.impactedLessons.length}. Le gérant les réorganise si votre absence est acceptée.</p> : null}
      {manager && absence.status === "PENDING" ? <DecideInstructorAbsence instructorAbsenceId={absence.id} about={about} /> : null}
      {manager && absence.status === "ACCEPTED" ? <CancelUnavailability id={absence.id} label="Annuler cette absence" about={about} /> : null}
    </article>
  );
}
