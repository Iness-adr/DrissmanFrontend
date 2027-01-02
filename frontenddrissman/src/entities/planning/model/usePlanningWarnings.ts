"use client";

import { useState } from "react";
import { ApiError, getPlanningWarnings, toApiError, type PlanningWarnings } from "@/shared/api";

export type PlanningWarning = PlanningWarnings["warnings"][number];
type Target = { enrollmentId: string; instructorId: string; startsAt: string; endsAt: string };

/**
 * Avertissements à montrer avant de planifier (dimanche, plages habituelles, demande d'absence en attente).
 * `confirm` répond vrai si la planification peut partir : rien à signaler, ou avertissements déjà lus pour ce créneau.
 */
export function usePlanningWarnings(siteId: string) {
  const [shown, setShown] = useState<{ key: string; warnings: PlanningWarning[] } | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function confirm({ enrollmentId, instructorId, startsAt, endsAt }: Target): Promise<boolean> {
    const query = { enrollmentId, instructorId, startsAt, endsAt };
    const key = JSON.stringify(query);
    if (shown?.key === key) return true;
    setChecking(true);
    setError(null);
    try {
      // maquette-only : absent du contrat officiel
      const { warnings } = (await getPlanningWarnings({ path: { siteId }, query })).data;
      setShown(warnings.length > 0 ? { key, warnings } : null);
      return warnings.length === 0;
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
      return false;
    } finally {
      setChecking(false);
    }
  }

  /** À appeler dès que le créneau ou l'élève change : les avertissements lus ne valent plus. */
  function clear() {
    setShown(null);
    setError(null);
  }

  return { warnings: shown?.warnings ?? [], checking, error, confirm, clear };
}
