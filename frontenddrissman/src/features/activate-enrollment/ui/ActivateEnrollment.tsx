"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { activateEnrollment, idempotencyHeaders, useIntentMutation } from "@/shared/api";
import { useHydrated, type IdempotencyIntent } from "@/shared/lib";
import { ApiErrorPanel, Button } from "@/shared/ui";

/** activateEnrollment – GER-005. Dossier complet et première échéance payée : vérifiés par le serveur. */
export function ActivateEnrollment({ enrollmentId }: { enrollmentId: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const run = useCallback(async (_input: null, intent: IdempotencyIntent) => (await activateEnrollment({ path: { enrollmentId }, headers: idempotencyHeaders(intent) })).data, [enrollmentId]);
  const { execute, pending, error } = useIntentMutation(`activate:${enrollmentId}`, run);

  return (
    <div>
      {error ? <ApiErrorPanel error={error} context={{ enrollmentsHref: "/gerant/inscriptions" }} onRetry={() => router.refresh()} /> : null}
      <Button variant="primary" loading={pending} disabled={!hydrated} onClick={() => void execute(null).then(done => done && router.refresh())}>
        Activer l’inscription
      </Button>
    </div>
  );
}
