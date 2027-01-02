import Link from "next/link";
import { getSiteLessons } from "@/entities/planning/server";
import { getActiveInstructors } from "@/entities/staff/server";
import { getVehicles } from "@/entities/vehicle/server";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { formatSlot, todayRange } from "@/shared/lib";
import { Button, ButtonLink, EmptyState, Field, Pagination, Select, StatusBadge, dashboardStyles as styles } from "@/shared/ui";

const PAGE_SIZE = 20;
export type PlanningParams = { from?: string; days?: string; instructorId?: string; vehicleId?: string };

export async function PlanningPage({ params, page }: { params: PlanningParams; page: number }) {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const days = params.days === "1" || params.days === "31" ? Number(params.days) : 7;
  const { from, to, date } = todayRange(days, params.from);
  const [lessons, instructors, vehicles] = await Promise.all([
    getSiteLessons(active.id, { from, to, instructorId: params.instructorId || undefined, vehicleId: params.vehicleId || undefined }, page, PAGE_SIZE),
    getActiveInstructors(active.id),
    getVehicles(active.id, 0, 100)
  ]);
  const query = Object.fromEntries(Object.entries({ from: date, days: String(days), instructorId: params.instructorId, vehicleId: params.vehicleId }).filter((entry): entry is [string, string] => Boolean(entry[1])));
  const all = { value: "", label: "Tous" };
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1>Planning • {active.label}</h1>
        <ButtonLink href="/gerant/planning/nouvelle" variant="primary">
          Planifier une séance
        </ButtonLink>
      </header>
      <form method="get" action="/gerant/planning" className={styles.filters} aria-label="Filtrer le planning">
        <Field key={date} label="À partir du" type="date" name="from" defaultValue={date} />
        <Select key={days} label="Période" name="days" defaultValue={String(days)} options={[{ value: "1", label: "Un jour" }, { value: "7", label: "Une semaine" }, { value: "31", label: "Un mois" }]} />
        <Select key={`i${params.instructorId}`} label="Moniteur" name="instructorId" defaultValue={params.instructorId ?? ""} options={[all, ...instructors.map(item => ({ value: item.id, label: item.name }))]} />
        <Select key={`v${params.vehicleId}`} label="Véhicule" name="vehicleId" defaultValue={params.vehicleId ?? ""} options={[all, ...vehicles.items.map(item => ({ value: item.id, label: item.registration }))]} />
        <Button type="submit" variant="secondary">
          Filtrer
        </Button>
      </form>
      {lessons.items.length === 0 ? (
        <EmptyState title="Aucune séance" description="Aucune séance sur cette période." />
      ) : (
        <>
          <ul className={`${styles.panel} ${styles.rows}`}>
            {lessons.items.map(lesson => (
              <li key={lesson.id}>
                <div className={styles.main}>
                  <h2>
                    <Link href={`/gerant/planning/${lesson.id}`}>{formatSlot(lesson)}</Link>
                  </h2>
                  <p>
                    {[lesson.student.displayName, lesson.instructor.displayName, lesson.vehicle.registration, lesson.meetingPoint].filter(Boolean).join(" • ")}
                  </p>
                </div>
                <StatusBadge status={lesson.status} />
              </li>
            ))}
          </ul>
          <Pagination page={page} size={PAGE_SIZE} totalItems={lessons.totalItems} hrefFor={target => `/gerant/planning?${new URLSearchParams({ ...query, page: String(target) })}`} />
        </>
      )}
    </div>
  );
}
