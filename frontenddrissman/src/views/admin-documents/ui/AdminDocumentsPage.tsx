import { getBaseDocuments } from "@/entities/catalog/server";
import { DOCUMENT_LABELS } from "@/entities/offer";
import { PublishDocumentList } from "@/features/publish-document-list";
import type { DocumentType, LicenceCode } from "@/shared/api";
import { formatDate, isoToDouala } from "@/shared/lib";
import { dashboardStyles as styles, EmptyState } from "@/shared/ui";

const names = (documents: DocumentType[]) => documents.map(type => DOCUMENT_LABELS[type]).join(", ");

/** Liste de base des pièces par permis (SEC-002, SADM-006). Le gérant peut la compléter dans son offre. */
export async function AdminDocumentsPage() {
  const { current, upcoming } = await getBaseDocuments();
  const lists = Object.entries(current) as [LicenceCode, DocumentType[]][];
  const { date: today } = isoToDouala(new Date().toISOString());

  return (
    <div className={styles.page}>
      <h1>Pièces exigées</h1>
      <p>Ces listes de base valent pour toutes les auto-écoles. Une nouvelle liste s’applique aux dossiers créés à partir de sa date ; les dossiers déjà ouverts gardent la leur.</p>
      <div className={styles.two}>
        <section className={styles.panel} aria-labelledby="listes">
          <h2 id="listes">Listes en vigueur</h2>
          {lists.length === 0 ? <EmptyState title="Aucune liste" description="Publiez la première liste." /> : null}
          <ul className={styles.rows}>
            {lists.map(([code, documents]) => (
              <li key={code} aria-label={`Permis ${code}`}>
                <strong>Permis {code}</strong>
                <span>{names(documents)}</span>
              </li>
            ))}
          </ul>
          {upcoming.length > 0 ? (
            <>
              <h3 className={styles.subtitle}>À venir</h3>
              <ul className={styles.rows}>
                {upcoming.map(item => (
                  <li key={`${item.licenceCategory}-${item.versionNumber}`}>
                    <strong>
                      Permis {item.licenceCategory}, à partir du {formatDate(item.effectiveFrom)}
                    </strong>
                    <span>{names(item.documents)}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
        <section className={styles.panel} aria-labelledby="nouvelle">
          <h2 id="nouvelle">Nouvelle liste</h2>
          <PublishDocumentList current={current} today={today} />
        </section>
      </div>
    </div>
  );
}
