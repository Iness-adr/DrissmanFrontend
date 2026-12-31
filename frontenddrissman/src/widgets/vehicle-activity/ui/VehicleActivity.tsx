import Link from "next/link";
import { getVehicleUse } from "@/entities/planning/server";
import { bookedMinutes } from "@/entities/vehicle";
import { getVehicleAvailability } from "@/entities/vehicle/server";
import { DeclareUnavailability, UnavailabilityCard } from "@/features/declare-unavailability";
import type { Vehicle } from "@/shared/api";
import { formatDuration, formatSlot } from "@/shared/lib";
import { dashboardStyles as styles, EmptyState, StatusBadge } from "@/shared/ui";

/** Disponibilité et occupation d'un véhicule. `manage` : le gérant déclare et annule ; le super-gérant consulte (décision 9). */
export async function VehicleActivity({ vehicle, manage }: { vehicle: Vehicle; manage: boolean }) {
  const [{ unavailabilities, state }, { upcoming: lessons, done }] = await Promise.all([getVehicleAvailability(vehicle.id), getVehicleUse(vehicle.siteId, vehicle.id)]);
  return (
    <>
      <section className={`${styles.panel} ${styles.stack}`} aria-labelledby="disponibilite">
        <h2 id="disponibilite">Disponibilité</h2>
        <p>{state}</p>
        {unavailabilities.length > 0 ? (
          <ul className={styles.stack} aria-label="Indisponibilités en cours et à venir">
            {unavailabilities.map(item => (
              <li key={item.id}>
                <UnavailabilityCard item={item} manage={manage} />
              </li>
            ))}
          </ul>
        ) : null}
        {manage ? <DeclareUnavailability target={{ kind: "vehicle", id: vehicle.id }} /> : <p>Le gérant du site déclare les indisponibilités.</p>}
      </section>
      <section className={`${styles.panel} ${styles.stack}`} aria-labelledby="occupation">
        <h2 id="occupation">Occupation</h2>
        <p>
          7 prochains jours : {formatDuration(bookedMinutes(lessons))} réservées. 30 derniers jours : {done.length} séance{done.length > 1 ? "s" : ""} effectuée{done.length > 1 ? "s" : ""}, {formatDuration(done.reduce((sum, lesson) => sum + lesson.durationMinutes, 0))}.
        </p>
        {lessons.length === 0 ? (
          <EmptyState title="Aucune séance" description="Aucune séance sur ce véhicule dans les 7 prochains jours." />
        ) : (
          <ul className={styles.rows}>
            {lessons.map(lesson => (
              <li key={lesson.id}>
                <div className={styles.main}>
                  <strong>{manage ? <Link href={`/gerant/planning/${lesson.id}`}>{formatSlot(lesson)}</Link> : formatSlot(lesson)}</strong>
                  <p>
                    {lesson.student.displayName} • {lesson.instructor.displayName}
                  </p>
                </div>
                <StatusBadge status={lesson.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
