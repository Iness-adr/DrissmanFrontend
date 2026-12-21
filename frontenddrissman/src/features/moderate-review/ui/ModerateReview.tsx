"use client";

// pending-decision: modération des avis (contrat : SEMESTRE_2), affichée en mode maquette.
import { moderateReview } from "@/shared/api";
import { pageStyles as styles, ReasonAction } from "@/shared/ui";

/** moderateReview – ADM-004 : garder ou masquer un avis signalé, avec un motif. */
export function ModerateReview({ reviewId, about }: { reviewId: string; about: string }) {
  const decide = (decision: "KEEP" | "HIDE") => (reason: string) => moderateReview({ path: { reviewId }, body: { decision, reason } });
  return (
    <div className={styles.row}>
      <ReasonAction label="Conserver" about={about} run={decide("KEEP")} />
      <ReasonAction label="Masquer" about={about} variant="tertiary" run={decide("HIDE")} />
    </div>
  );
}
