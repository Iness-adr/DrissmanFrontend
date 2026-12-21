"use client";

import { useRouter } from "next/navigation";
import { useIntentMutation } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button } from "@/shared/ui";
import { openEnrollment } from "../api/createEnrollment";

/** « Créer mon dossier » à partir d'un devis valide. */
export function OpenEnrollment({ quoteId, offerId, siteId }: { quoteId: string; offerId: string; siteId: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { execute, pending, error } = useIntentMutation(`drissman:enrollment:${quoteId}`, (id: string, intent) => openEnrollment(id, intent));

  async function onClick() {
    const enrollment = await execute(quoteId);
    if (enrollment) router.push(`/souscrire/dossier/${enrollment.id}?etape=cgv`);
  }

  return (
    <div>
      {error ? <ApiErrorPanel error={error} context={{ offerId, siteId }} onRetry={() => void onClick()} /> : null}
      <Button variant="primary" onClick={() => void onClick()} loading={pending} disabled={!hydrated}>
        Créer mon dossier
      </Button>
    </div>
  );
}
