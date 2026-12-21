import type { ApiError, Slot, SlotConflict } from "@/shared/api";
import { formatSlot } from "@/shared/lib";
import { Alert, ApiErrorPanel, Button } from "@/shared/ui";
import type { Resources } from "./SlotFields";

const RESOURCE_LABELS: Record<SlotConflict["resource"], string> = { STUDENT: "Élève", INSTRUCTOR: "Moniteur", VEHICLE: "Véhicule" };

/** Erreur de planification. Pour un conflit : ressources occupées et créneaux proposés par le serveur. */
export function ScheduleError({ error, resources, onPick, onRetry }: { error: ApiError; resources: Resources; onPick: (slot: Slot) => void; onRetry: () => void }) {
  if (error.code !== "SCHEDULE_CONFLICT") return <ApiErrorPanel error={error} onRetry={onRetry} />;
  const name = (conflict: SlotConflict) =>
    conflict.resource === "INSTRUCTOR" ? resources.instructors.find(item => item.id === conflict.resourceId)?.name : resources.vehicles.find(item => item.id === conflict.resourceId)?.registration;
  return (
    <Alert variant="error" title={error.message}>
      <ul>
        {error.conflicts.map(conflict => (
          <li key={`${conflict.resource}-${conflict.startsAt}`}>
            {RESOURCE_LABELS[conflict.resource]} {name(conflict)} déjà occupé : {formatSlot(conflict)}
          </li>
        ))}
      </ul>
      {error.alternatives.length > 0 ? (
        <>
          <p>Créneaux proposés (choisissez-en un, puis enregistrez) :</p>
          <ul>
            {error.alternatives.map(slot => (
              <li key={`${slot.startsAt}-${slot.vehicleId}-${slot.instructor?.id}`}>
                <Button variant="tertiary" onClick={() => onPick(slot)}>
                  {[formatSlot(slot), slot.instructor?.displayName, resources.vehicles.find(item => item.id === slot.vehicleId)?.registration].filter(Boolean).join(" • ")}
                </Button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>Aucun autre créneau n’est proposé.</p>
      )}
    </Alert>
  );
}
