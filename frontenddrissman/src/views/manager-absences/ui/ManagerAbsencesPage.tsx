import Link from "next/link";
import { getInstructorAbsences, getSiteAbsences } from "@/entities/absence/server";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { EmptyState, Pagination, dashboardStyles as styles } from "@/shared/ui";
import { InstructorAbsenceCard } from "@/widgets/instructor-absence";
import { StudentAbsenceCard } from "@/widgets/student-absence";

const PAGE_SIZE = 10;

/** Absences du site : demandes des moniteurs à décider, et absences des élèves avec le geste du gérant. */
export async function ManagerAbsencesPage({ students, page }: { students: boolean; page: number }) {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const view = students ? "eleves" : "moniteurs";
  const list = students ? await studentList(active.id, page) : await instructorList(active.id, page);
  return (
    <div className={styles.page}>
      <h1>Absences • {active.label}</h1>
      <nav aria-label="Vue des absences">
        <ul className={styles.tabs}>
          <li>
            <Link href="/gerant/absences" aria-current={students ? undefined : "page"}>
              Moniteurs
            </Link>
          </li>
          <li>
            <Link href="/gerant/absences?vue=eleves" aria-current={students ? "page" : undefined}>
              Élèves
            </Link>
          </li>
        </ul>
      </nav>
      <h2 className="sr-only">{students ? "Absences des élèves" : "Absences des moniteurs"}</h2>
      <p>{students ? "Les heures sont rendues automatiquement si l’élève a prévenu au moins 24 h avant et déposé un justificatif. Dans les autres cas, vous seul pouvez décider de les rendre." : "Les demandes à décider viennent d’abord."}</p>
      {list.totalItems === 0 ? (
        <EmptyState title="Aucune absence" description="Rien à afficher pour le moment." />
      ) : (
        <>
          <ul className={styles.stack}>{list.cards}</ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={list.totalItems} hrefFor={target => `/gerant/absences?vue=${view}&page=${target}`} />
        </>
      )}
    </div>
  );
}

async function studentList(siteId: string, page: number) {
  const { items, totalItems } = await getSiteAbsences(siteId, page, PAGE_SIZE);
  return { totalItems, cards: items.map(report => (report.lesson ? <li key={report.id}><StudentAbsenceCard report={report} lesson={report.lesson} /></li> : null)) };
}

async function instructorList(siteId: string, page: number) {
  const { items, totalItems } = await getInstructorAbsences(siteId, {}, page, PAGE_SIZE);
  return { totalItems, cards: items.map(absence => <li key={absence.id}><InstructorAbsenceCard absence={absence} viewer="manager" /></li>) };
}
