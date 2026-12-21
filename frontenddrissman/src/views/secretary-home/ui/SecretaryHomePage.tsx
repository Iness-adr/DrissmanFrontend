import { CircleCheck, CircleX, FileClock, FilePen, FileText, FolderOpen } from "lucide-react";
import Link from "next/link";
import { getSiteAbsences } from "@/entities/absence/server";
import { countSiteEnrollments, getSiteEnrollments } from "@/entities/dossier-queue/server";
import type { FileStatus } from "@/shared/api";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { getStatusDefinition } from "@/shared/theme";
import { EmptyState } from "@/shared/ui";
import { DossierTable } from "@/widgets/dossier-table";
import styles from "./SecretaryHomePage.module.css";

const CARDS: { status: FileStatus; icon: typeof FileText }[] = [
  { status: "PENDING", icon: FileText },
  { status: "UNDER_REVIEW", icon: FileClock },
  { status: "INCOMPLETE", icon: FilePen },
  { status: "COMPLETE", icon: CircleCheck },
  { status: "REFUSED", icon: CircleX }
];

/** Compteurs calculés depuis les listes du contrat (décision 7). */
export async function SecretaryHomePage() {
  const context = await getSessionContext();
  const { active } = await getActiveSite(context, "SECRETAIRE");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const [latest, counts, absences] = await Promise.all([
    getSiteEnrollments(active.id, {}, 0, 5),
    Promise.all(CARDS.map(card => countSiteEnrollments(active.id, { fileStatus: card.status }))),
    getSiteAbsences(active.id, "JUSTIFICATION_SUBMITTED", 0, 1)
  ]);
  return (
    <div className={styles.page}>
      <header className={styles.banner}>
        <h1>Bonjour {context.displayName} !</h1>
        <p>Secrétariat • {active.label}</p>
      </header>

      <section aria-labelledby="dossiers">
        <h2 id="dossiers">Dossiers d’inscription</h2>
        <ul className={styles.stats}>
          <li>
            <FolderOpen size={28} aria-hidden="true" focusable="false" />
            <Link href="/secretaire/dossiers">Tous les dossiers : {latest.totalItems}</Link>
          </li>
          {CARDS.map(({ status, icon: Icon }, index) => (
            <li key={status}>
              <Icon size={28} aria-hidden="true" focusable="false" />
              <div>
                <span>{getStatusDefinition(status).label}</span>
                <Link href={`/secretaire/dossiers?fileStatus=${status}`}>
                  {counts[index]} dossier{(counts[index] ?? 0) > 1 ? "s" : ""}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.panel} aria-labelledby="derniers">
        <header className={styles.head}>
          <h2 id="derniers">Derniers dossiers</h2>
          <Link href="/secretaire/dossiers">Voir tout</Link>
        </header>
        {latest.items.length > 0 ? <DossierTable items={latest.items} label="Derniers dossiers reçus" caption="Cinq derniers dossiers du site" /> : <EmptyState title="Aucun dossier" description="Les inscriptions soumises apparaissent ici." />}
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
