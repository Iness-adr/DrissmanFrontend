import { getMyAbsences } from "@/entities/absence/server";
import { getAvailability } from "@/entities/staff/server";
import { RequestAbsence } from "@/features/declare-unavailability";
import { SetAvailability } from "@/features/set-availability";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { EmptyState, Pagination, dashboardStyles as styles } from "@/shared/ui";
import { InstructorAbsenceCard } from "@/widgets/instructor-absence";

const PAGE_SIZE = 10;

/** Le moniteur saisit ses plages habituelles, demande une absence et suit la réponse du gérant (P-01, P-14). */
export async function InstructorAvailabilityPage({ page }: { page: number }) {
  const context = await getSessionContext();
  const { active } = await getActiveSite(context, "MONITEUR");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const [availability, absences] = await Promise.all([getAvailability(context.userId), getMyAbsences(page, PAGE_SIZE)]);
  return (
    <div className={styles.page}>
      <h1>Mes disponibilités</h1>
      <section className={`${styles.panel} ${styles.stack}`} aria-labelledby="plages">
        <h2 id="plages">Plages habituelles (heure de Douala)</h2>
        <p>Les créneaux sont proposés dans ces plages, jamais le dimanche. Le gérant peut planifier en dehors, après un avertissement.</p>
        <SetAvailability owner={{ kind: "instructor", id: context.userId, siteId: active.id }} initial={availability.find(item => item.siteId === active.id)?.slots ?? []} />
      </section>
      <section className={`${styles.panel} ${styles.stack}`} aria-labelledby="demande">
        <h2 id="demande">Demander une absence</h2>
        <p>Le gérant voit les séances touchées avant de répondre. Vous pourrez joindre un justificatif après l’envoi.</p>
        <RequestAbsence />
      </section>
      <section aria-labelledby="absences">
        <h2 id="absences">Mes absences</h2>
        {absences.items.length === 0 ? (
          <EmptyState title="Aucune absence" description="Vos demandes et leur réponse apparaissent ici." />
        ) : (
          <>
            <ul className={styles.stack}>
              {absences.items.map(absence => (
                <li key={absence.id}>
                  <InstructorAbsenceCard absence={absence} viewer="instructor" />
                </li>
              ))}
            </ul>
            <Pagination page={page} size={PAGE_SIZE} totalItems={absences.totalItems} hrefFor={target => `/moniteur/disponibilites?page=${target}`} />
          </>
        )}
      </section>
    </div>
  );
}
