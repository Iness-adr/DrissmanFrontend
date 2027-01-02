import Link from "next/link";
import { notFound } from "next/navigation";
import { getInstructorAbsences } from "@/entities/absence/server";
import { getActiveInstructors, getAvailability } from "@/entities/staff/server";
import { DeclareUnavailability } from "@/features/declare-unavailability";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { EmptyState, Pagination, WeekSlots, dashboardStyles as styles } from "@/shared/ui";
import { InstructorAbsenceCard } from "@/widgets/instructor-absence";

const PAGE_SIZE = 10;

/** Le gérant lit les plages du moniteur ; il ne peut déclarer pour lui qu'une absence exceptionnelle (P-01). */
export async function InstructorPage({ instructorId, page }: { instructorId: string; page: number }) {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const instructor = (await getActiveInstructors(active.id)).find(item => item.id === instructorId);
  if (!instructor) notFound();
  const [availability, absences] = await Promise.all([getAvailability(instructor.id), getInstructorAbsences(active.id, { instructorId: instructor.id }, page, PAGE_SIZE)]);
  const slots = availability.find(item => item.siteId === active.id)?.slots ?? [];
  return (
    <div className={styles.page}>
      <p>
        <Link href="/gerant/personnel">Retour au personnel</Link>
      </p>
      <h1>Disponibilités de {instructor.name}</h1>
      <section className={styles.panel} aria-labelledby="plages">
        <h2 id="plages">Plages habituelles sur {active.label} (heure de Douala)</h2>
        <p>Le moniteur saisit lui-même ses plages.</p>
        {slots.length > 0 ? <WeekSlots slots={slots} /> : <p>Aucune plage indiquée pour le moment.</p>}
      </section>
      <section className={`${styles.panel} ${styles.stack}`} aria-labelledby="declarer">
        <h2 id="declarer">Déclarer une absence exceptionnelle</h2>
        <p>L’absence prend effet tout de suite et le moniteur en est informé.</p>
        <DeclareUnavailability target={{ kind: "instructor", id: instructor.id }} />
      </section>
      <section aria-labelledby="historique">
        <h2 id="historique">Absences</h2>
        {absences.items.length === 0 ? (
          <EmptyState title="Aucune absence" description="Les demandes et les absences déclarées restent visibles ici." />
        ) : (
          <>
            <ul className={styles.stack}>
              {absences.items.map(absence => (
                <li key={absence.id}>
                  <InstructorAbsenceCard absence={absence} viewer="manager" />
                </li>
              ))}
            </ul>
            <Pagination page={page} size={PAGE_SIZE} totalItems={absences.totalItems} hrefFor={target => `/gerant/moniteurs/${instructor.id}?page=${target}`} />
          </>
        )}
      </section>
    </div>
  );
}
