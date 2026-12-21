import Link from "next/link";
import { getSiteEnrollments } from "@/entities/dossier-queue/server";
import { getActiveInstructors } from "@/entities/staff/server";
import { getVehicles } from "@/entities/vehicle/server";
import { PlanLesson } from "@/features/plan-lesson";
import { findSlots } from "@/features/search-slots/server";
import { ApiError } from "@/shared/api";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { doualaToIso, formatSlot } from "@/shared/lib";
import { Button, EmptyState, Field, Select, dashboardStyles as styles } from "@/shared/ui";
import { initialSlot, type NewLessonParams } from "../model/params";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function NewLessonPage({ params }: { params: NewLessonParams }) {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const [enrollments, instructors, vehicles] = await Promise.all([getSiteEnrollments(active.id, { status: "ACTIVE" }, 0, 100), getActiveInstructors(active.id), getVehicles(active.id, 0, 100)]);
  const students = enrollments.items.map(item => ({ enrollmentId: item.id, name: `${item.student.displayName} (permis ${item.licenceCategory})` }));
  const resources = { instructors, vehicles: vehicles.items };

  // pending-decision: la recherche de créneaux (searchSlots) peut encore changer.
  const searched = Boolean(params.enrollmentId && params.from && params.to && DATE.test(params.from) && DATE.test(params.to));
  let search: Awaited<ReturnType<typeof findSlots>> | ApiError | null = null;
  if (searched) {
    search = await findSlots(active.id, { enrollmentId: params.enrollmentId ?? "", from: doualaToIso(params.from ?? "", "00:00"), to: doualaToIso(params.to ?? "", "23:59"), durationMinutes: Number(params.duration) || 60 }).catch((error: unknown) => {
      if (error instanceof ApiError) return error;
      throw error;
    });
  }
  // Une erreur ne traverse pas la frontière serveur/client : on ne passe au panneau que son message.
  const failure = search instanceof ApiError ? search.message : null;
  const slots = Array.isArray(search) ? search : null;
  const initial = initialSlot(params);

  return (
    <div className={styles.page}>
      <p>
        <Link href="/gerant/planning">Retour au planning</Link>
      </p>
      <h1>Planifier une séance • {active.label}</h1>
      <section className={styles.panel} aria-labelledby="recherche">
        <h2 id="recherche">Chercher des créneaux libres</h2>
        <form method="get" action="/gerant/planning/nouvelle" className={styles.filters} aria-label="Chercher des créneaux">
          <Select label="Élève à placer" name="enrollmentId" defaultValue={params.enrollmentId ?? ""} placeholder="Choisir…" options={students.map(item => ({ value: item.enrollmentId, label: item.name }))} required />
          <Field label="Du" type="date" name="from" defaultValue={params.from} required />
          <Field label="Au" type="date" name="to" defaultValue={params.to} required />
          <Field label="Durée souhaitée (minutes)" type="number" name="duration" min={15} step={15} defaultValue={params.duration ?? "60"} required />
          <Button type="submit" variant="secondary">
            Chercher
          </Button>
        </form>
        {failure ? <p role="alert">{failure}</p> : null}
        {slots && slots.length === 0 ? <p>Aucun créneau libre sur cette période.</p> : null}
        {slots && slots.length > 0 ? (
          <ul aria-label="Créneaux libres">
            {slots.map(slot => (
              <li key={`${slot.startsAt}-${slot.vehicleId}-${slot.instructor?.id}`}>
                <Link
                  href={`/gerant/planning/nouvelle?${new URLSearchParams({ enrollmentId: params.enrollmentId ?? "", startsAt: slot.startsAt, endsAt: slot.endsAt, ...(slot.instructor ? { instructorId: slot.instructor.id } : {}), ...(slot.vehicleId ? { vehicleId: slot.vehicleId } : {}) })}`}
                >
                  {[formatSlot(slot), slot.instructor?.displayName, vehicles.items.find(item => item.id === slot.vehicleId)?.registration].filter(Boolean).join(" • ")}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
      {students.length === 0 ? (
        <EmptyState title="Aucun élève actif" description="Activez une inscription pour planifier une séance." />
      ) : (
        <PlanLesson key={JSON.stringify(initial)} siteId={active.id} students={students} resources={resources} initial={initial} />
      )}
    </div>
  );
}
