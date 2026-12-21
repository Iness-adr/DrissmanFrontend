import Link from "next/link";
import { getSiteAbsences } from "@/entities/absence/server";
import { countSiteEnrollments } from "@/entities/dossier-queue/server";
import type { FileStatus } from "@/shared/api";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { EmptyState, StatusBadge, pageStyles as styles } from "@/shared/ui";

const FILE_STATUSES: FileStatus[] = ["PENDING", "UNDER_REVIEW", "INCOMPLETE", "COMPLETE", "REFUSED"];

/** Compteurs calculés depuis les listes du contrat (décision 7). */
export async function SecretaryHomePage() {
  const { active } = await getActiveSite(await getSessionContext(), "SECRETAIRE");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const [total, counts, absences] = await Promise.all([
    countSiteEnrollments(active.id, {}),
    Promise.all(FILE_STATUSES.map(fileStatus => countSiteEnrollments(active.id, { fileStatus }))),
    getSiteAbsences(active.id, "JUSTIFICATION_SUBMITTED", 0, 1)
  ]);
  return (
    <div className={styles.page}>
      <h1>Secrétariat • {active.label}</h1>
      <section aria-labelledby="dossiers">
        <h2 id="dossiers">Dossiers d’inscription</h2>
        <ul className={styles.grid}>
          <li className={styles.panel}>
            <Link href="/secretaire/dossiers">Tous les dossiers : {total}</Link>
          </li>
          {FILE_STATUSES.map((status, index) => (
            <li key={status} className={styles.panel}>
              <StatusBadge status={status} />
              <Link href={`/secretaire/dossiers?fileStatus=${status}`}>
                {counts[index]} dossier{(counts[index] ?? 0) > 1 ? "s" : ""}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.panel} aria-labelledby="absences">
        <h2 id="absences">Justificatifs d’absence</h2>
        <p>
          <Link href="/secretaire/justificatifs">{absences.totalItems} à traiter</Link>
        </p>
      </section>
    </div>
  );
}
