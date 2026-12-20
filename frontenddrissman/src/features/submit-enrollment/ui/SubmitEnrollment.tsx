"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useIntentMutation } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Checkbox } from "@/shared/ui";
import { submitWithTerms } from "../api/submit";

export type SubmitEnrollmentProps = {
  enrollmentId: string;
  /** Version de l'offre dont l'élève accepte les conditions. */
  termsVersion: string;
  /** Faux tant que toutes les pièces ne sont pas déposées : la soumission est alors refusée. */
  documentsReady: boolean;
  /** Conditions d'annulation et de remboursement de l'offre, affichées avant l'acceptation. */
  terms: { cancellationPolicy: string; refundPolicy: string } | null;
};

export function SubmitEnrollment({ enrollmentId, termsVersion, documentsReady, terms }: SubmitEnrollmentProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [accepted, setAccepted] = useState(false);
  const { execute, pending, error } = useIntentMutation(`drissman:submit:${enrollmentId}`, (id: string, intent) => submitWithTerms(id, termsVersion, intent));

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!accepted) return;
    if ((await execute(enrollmentId)) !== undefined) router.refresh();
  }

  return (
    <form onSubmit={event => void onSubmit(event)} aria-labelledby="soumission">
      <h2 id="soumission">Soumettre mon dossier</h2>
      {terms ? (
        <>
          <p>Annulation : {terms.cancellationPolicy}</p>
          <p>Remboursement : {terms.refundPolicy}</p>
        </>
      ) : null}
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      {!documentsReady ? <p>Déposez toutes les pièces demandées pour pouvoir soumettre votre dossier.</p> : null}
      <Checkbox label="J’ai lu et j’accepte les conditions d’annulation et de remboursement de cette offre." checked={accepted} onChange={event => setAccepted(event.target.checked)} disabled={!documentsReady} />
      <Button type="submit" variant="primary" loading={pending} disabled={!hydrated || !documentsReady || !accepted}>
        Soumettre mon dossier
      </Button>
    </form>
  );
}
