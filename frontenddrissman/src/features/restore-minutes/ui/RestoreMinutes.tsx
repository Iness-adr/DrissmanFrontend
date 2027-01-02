"use client";

import { restoreAbsenceMinutes } from "@/shared/api";
import { ReasonAction } from "@/shared/ui";

/** Geste volontaire du gérant (P-12) : rend toutes les heures retenues pour la séance, une seule fois, avec un motif conservé. */
export function RestoreMinutes({ absenceReportId, about }: { absenceReportId: string; about: string }) {
  // maquette-only : absent du contrat officiel
  return <ReasonAction label="Rendre les heures" about={about} run={reason => restoreAbsenceMinutes({ path: { absenceReportId }, body: { reason } })} />;
}
