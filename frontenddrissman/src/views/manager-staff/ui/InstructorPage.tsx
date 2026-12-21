import Link from "next/link";
import { notFound } from "next/navigation";
import { getActiveInstructors, getAvailability } from "@/entities/staff/server";
import { DeclareUnavailability } from "@/features/declare-unavailability";
import { SetAvailability } from "@/features/set-availability";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { EmptyState, dashboardStyles as styles } from "@/shared/ui";

export async function InstructorPage({ instructorId }: { instructorId: string }) {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const instructor = (await getActiveInstructors(active.id)).find(item => item.id === instructorId);
  if (!instructor) notFound();
  const slots = (await getAvailability(instructor.id)).find(item => item.siteId === active.id)?.slots ?? [];
  return (
    <div className={styles.page}>
      <p>
        <Link href="/gerant/personnel">Retour au personnel</Link>
      </p>
      <h1>Disponibilités de {instructor.name}</h1>
      <section className={styles.panel} aria-labelledby="plages">
        <h2 id="plages">Plages hebdomadaires sur {active.label} (heure de Douala)</h2>
        <SetAvailability instructorId={instructor.id} siteId={active.id} initial={slots} />
      </section>
      <section className={styles.panel} aria-labelledby="indispo">
        <h2 id="indispo">Indisponibilités</h2>
        <DeclareUnavailability target={{ kind: "instructor", id: instructor.id }} />
      </section>
    </div>
  );
}
