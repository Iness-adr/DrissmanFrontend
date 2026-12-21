import Link from "next/link";
import { ABSENCE_STATUS_FILTERS } from "@/entities/absence";
import { getSiteAbsences } from "@/entities/absence/server";
import { DecideAbsence } from "@/features/decide-absence";
import { DocumentViewer } from "@/features/view-document";
import type { AbsenceReport } from "@/shared/api";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { formatDateTime } from "@/shared/lib";
import { EmptyState, Pagination, StatusBadge, dashboardStyles as styles } from "@/shared/ui";

const PAGE_SIZE = 20;
const WITH_DOCUMENT: AbsenceReport["status"][] = ["JUSTIFICATION_SUBMITTED", "JUSTIFIED", "JUSTIFICATION_REJECTED"];

export async function AbsenceQueuePage({ status, page }: { status: AbsenceReport["status"]; page: number }) {
  const { active } = await getActiveSite(await getSessionContext(), "SECRETAIRE");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const result = await getSiteAbsences(active.id, status, page, PAGE_SIZE);

  return (
    <div className={styles.page}>
      <h1>Justificatifs d’absence • {active.label}</h1>
      <nav aria-label="État des justificatifs">
        <ul className={styles.tabs}>
          {ABSENCE_STATUS_FILTERS.map(filter => (
            <li key={filter.value}>
              <Link href={`/secretaire/justificatifs?status=${filter.value}`} aria-current={filter.value === status ? "page" : undefined}>
                {filter.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {result.items.length === 0 ? (
        <EmptyState title="Aucun justificatif" description="Rien à afficher dans cette catégorie." />
      ) : (
        <>
          <ul className={styles.stack}>
            {result.items.map(report => {
              const label = `${report.reportedBy.displayName}, ${formatDateTime(report.reportedAt)}`;
              return (
                <li key={report.id} className={`${styles.panel} ${styles.stack}`} aria-label={label}>
                  <header className={styles.head}>
                    <h2>{report.reportedBy.displayName}</h2>
                    <StatusBadge status={report.status} />
                  </header>
                  <p>Signalée le {formatDateTime(report.reportedAt)}</p>
                  <p>Motif indiqué : {report.reason}</p>
                  {report.justificationDeadline ? <p>Justificatif attendu avant le {formatDateTime(report.justificationDeadline)}</p> : null}
                  {WITH_DOCUMENT.includes(report.status) ? <DocumentViewer source={{ kind: "justification", id: report.id }} title={`Justificatif de ${report.reportedBy.displayName}`} /> : null}
                  {report.status === "JUSTIFICATION_SUBMITTED" ? <DecideAbsence absenceReportId={report.id} label={label} /> : null}
                </li>
              );
            })}
          </ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={result.totalItems} hrefFor={target => `/secretaire/justificatifs?status=${status}&page=${target}`} />
        </>
      )}
    </div>
  );
}
