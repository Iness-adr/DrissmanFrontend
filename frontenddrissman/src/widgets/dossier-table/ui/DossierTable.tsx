import Link from "next/link";
import type { Enrollment } from "@/shared/api";
import { formatDate, formatRelative } from "@/shared/lib";
import { StatusBadge, pageStyles } from "@/shared/ui";
import styles from "./DossierTable.module.css";

/** « 28/12/2026 (il y a 3 j) » ; au-delà d'une semaine, la date suffit. */
function submitted(value: string): string {
  const date = formatDate(value);
  const age = formatRelative(value);
  return age === date ? date : `${date} (${age.toLowerCase()})`;
}

/** Dossiers d'un site (maquettes 02 et 03). La décision se prend dans la fiche, jamais depuis la liste. */
export function DossierTable({ items, label, caption }: { items: Enrollment[]; label: string; caption: string }) {
  return (
    <div className={pageStyles.scroll} tabIndex={0} role="region" aria-label={label}>
      <table className={styles.table}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Candidat</th>
            <th scope="col">Offre</th>
            <th scope="col">Soumis le</th>
            <th scope="col">Inscription</th>
            <th scope="col">Dossier</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map(enrollment => {
            const name = enrollment.student.displayName;
            const href = `/secretaire/dossiers/${enrollment.id}`;
            const toCheck = enrollment.status === "SUBMITTED" && (enrollment.fileStatus === "PENDING" || enrollment.fileStatus === "UNDER_REVIEW");
            return (
              <tr key={enrollment.id}>
                <th scope="row">{name}</th>
                <td>{enrollment.offerName ?? `Permis ${enrollment.licenceCategory}`}</td>
                <td>{enrollment.submittedAt ? submitted(enrollment.submittedAt) : "—"}</td>
                <td>
                  <StatusBadge status={enrollment.status} />
                </td>
                <td>
                  {/* Un brouillon n'est pas « en attente » du secrétariat : l'élève ne l'a pas encore soumis. */}
                  {enrollment.status === "DRAFT" ? "Pas encore soumis" : <StatusBadge status={enrollment.fileStatus} />}
                </td>
                <td>
                  <div className={styles.actions}>
                    <Link href={href} aria-label={`Voir le dossier de ${name}`}>
                      Voir
                    </Link>
                    {toCheck ? (
                      <Link href={`${href}#pieces`} aria-label={`Vérifier le dossier de ${name}`}>
                        Vérifier
                      </Link>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
