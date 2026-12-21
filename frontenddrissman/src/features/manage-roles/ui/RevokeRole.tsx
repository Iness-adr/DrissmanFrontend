"use client";

import { revokeRoleAssignment } from "@/shared/api";
import { ReasonAction } from "@/shared/ui";

/** revokeRoleAssignment – ADM-002. */
export function RevokeRole({ roleAssignmentId, about }: { roleAssignmentId: string; about: string }) {
  return <ReasonAction label="Révoquer" about={about} variant="tertiary" run={reason => revokeRoleAssignment({ path: { roleAssignmentId }, body: { reason } })} />;
}
