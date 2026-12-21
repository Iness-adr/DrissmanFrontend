"use client";

import { decideOrganization, type OrganizationDecision, type OrganizationStatus } from "@/shared/api";
import { pageStyles as styles, ReasonAction, type ReasonActionProps } from "@/shared/ui";

type Choice = [OrganizationDecision["decision"], string, ReasonActionProps["variant"]];

// Décisions proposées selon l'état ; le serveur reste juge (409 sinon).
const CHOICES: Record<OrganizationStatus, Choice[]> = {
  PENDING: [["APPROVE", "Approuver", "primary"], ["REJECT", "Rejeter", "secondary"]],
  ACTIVE: [["SUSPEND", "Suspendre", "secondary"], ["DEACTIVATE", "Désactiver", "tertiary"]],
  SUSPENDED: [["REACTIVATE", "Réactiver", "primary"], ["DEACTIVATE", "Désactiver", "tertiary"]],
  REJECTED: [],
  DEACTIVATED: []
};

/** decideOrganization – ADM-001 : motif obligatoire. */
export function DecideOrganization({ organizationId, name, status }: { organizationId: string; name: string; status: OrganizationStatus }) {
  if (CHOICES[status].length === 0) return <p>Aucune décision n’est possible dans cet état.</p>;
  return (
    <div className={styles.row}>
      {CHOICES[status].map(([decision, label, variant]) => (
        <ReasonAction key={decision} label={label} about={name} variant={variant} run={reason => decideOrganization({ path: { organizationId }, body: { decision, reason } })} />
      ))}
    </div>
  );
}
