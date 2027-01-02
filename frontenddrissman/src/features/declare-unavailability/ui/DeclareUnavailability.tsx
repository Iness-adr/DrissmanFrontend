"use client";

import { createInstructorUnavailability, createVehicleUnavailability } from "@/shared/api";
import { PeriodForm } from "./PeriodForm";

type Target = { kind: "instructor" | "vehicle"; id: string };

/** createInstructorUnavailability, createVehicleUnavailability – GER-012 : effet immédiat ; la page relit la liste. */
export function DeclareUnavailability({ target }: { target: Target }) {
  const instructor = target.kind === "instructor";
  return (
    <PeriodForm
      label={instructor ? "Déclarer une absence" : "Déclarer une indisponibilité"}
      submitLabel={instructor ? "Déclarer l’absence" : "Déclarer l’indisponibilité"}
      doneLabel={instructor ? "Absence enregistrée." : "Indisponibilité enregistrée."}
      send={body => (instructor ? createInstructorUnavailability({ path: { instructorId: target.id }, body }) : createVehicleUnavailability({ path: { vehicleId: target.id }, body }))}
    />
  );
}
