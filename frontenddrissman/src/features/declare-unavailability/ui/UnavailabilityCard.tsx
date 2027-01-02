import type { Unavailability } from "@/shared/api";
import { formatSlot } from "@/shared/lib";
import { Alert } from "@/shared/ui";
import { CancelUnavailability } from "./CancelUnavailability";

/** Une indisponibilité de véhicule et les séances qu'elle touche. `manage`, réservé au gérant : annuler, et ouvrir les séances à replanifier. */
export function UnavailabilityCard({ item, manage }: { item: Unavailability; manage: boolean }) {
  return (
    <Alert variant={item.impactedLessons.length > 0 ? "warning" : "info"} title={`Indisponible : ${item.reason}`}>
      <p>{formatSlot(item)}</p>
      {item.impactedLessons.length > 0 ? (
        <>
          <p>Séances touchées, à replanifier :</p>
          <ul>
            {item.impactedLessons.map(lesson => (
              <li key={lesson.id}>
                {manage ? (
                  <a href={`/gerant/planning/${lesson.id}`}>
                    {lesson.student.displayName}, {formatSlot(lesson)}
                  </a>
                ) : (
                  `${lesson.student.displayName}, ${formatSlot(lesson)}`
                )}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>Aucune séance touchée.</p>
      )}
      {manage ? <CancelUnavailability id={item.id} label="Annuler cette indisponibilité" about={`${item.reason}, ${formatSlot(item)}`} /> : null}
    </Alert>
  );
}
