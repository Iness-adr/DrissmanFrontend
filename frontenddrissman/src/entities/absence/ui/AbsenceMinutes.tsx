import type { AbsenceReport } from "@/shared/api";
import { formatDate, formatDuration } from "@/shared/lib";

/** Ce que l'absence a coûté et ce qui a été rendu, avec l'origine de la restitution. */
export function AbsenceMinutes({ report }: { report: AbsenceReport }) {
  const { deductedMinutes = 0, restitution } = report;
  return (
    <>
      <p>{deductedMinutes > 0 ? `Heures retenues pour cette séance : ${formatDuration(deductedMinutes)}` : "Aucune heure n’est retenue pour cette séance."}</p>
      {restitution ? (
        <p>
          Heures rendues le {formatDate(restitution.restoredAt)} : {formatDuration(restitution.minutes)}
          {restitution.origin === "AUTOMATIC" ? " (justificatif déposé)" : ` (geste de l’auto-école${restitution.reason ? `, motif : ${restitution.reason}` : ""})`}
        </p>
      ) : null}
    </>
  );
}
