"use client";

import { refuseEnrollment } from "@/shared/api";
import { ReasonAction } from "@/shared/ui";

/** refuseEnrollment – GER-005. Le serveur ouvre lui-même le remboursement si l'élève a payé : rien d'autre à appeler. */
export function RefuseEnrollment({ enrollmentId, studentName }: { enrollmentId: string; studentName: string }) {
  return <ReasonAction label="Refuser l’inscription" about={studentName} run={reason => refuseEnrollment({ path: { enrollmentId }, body: { reason } })} />;
}
