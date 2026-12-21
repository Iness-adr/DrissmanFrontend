"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, publishOffer, toApiError, withdrawOffer, type Offer } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, Modal } from "@/shared/ui";

/** publishOffer – GER-003 ; withdrawOffer – GER-004. Chaque action est confirmée. */
export function ChangeOfferStatus({ offer }: { offer: Offer }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [error, setError] = useState<ApiError | null>(null);
  const publish = offer.status === "DRAFT";
  if (!publish && offer.status !== "PUBLISHED") return null;
  const label = publish ? "Publier l’offre" : "Retirer l’offre";

  async function run() {
    if (!publish && !reason.trim()) return setReasonError("Indiquez le motif du retrait.");
    setReasonError(undefined);
    setConfirming(false);
    setPending(true);
    setError(null);
    try {
      await (publish ? publishOffer({ path: { offerId: offer.id } }) : withdrawOffer({ path: { offerId: offer.id }, body: { reason: reason.trim() } }));
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      <Button variant="secondary" loading={pending} disabled={!hydrated} onClick={() => setConfirming(true)}>
        {label}
      </Button>
      <Modal open={confirming} onClose={() => setConfirming(false)} title={label}>
        <p>{publish ? "Une offre publiée est visible du public et ne peut plus être modifiée." : "L’offre ne sera plus proposée aux nouveaux élèves."}</p>
        {publish ? null : <Field label="Motif du retrait" required value={reason} error={reasonError} onChange={event => setReason(event.target.value)} />}
        <Button variant="secondary" onClick={() => void run()}>
          Confirmer
        </Button>
        <Button variant="tertiary" onClick={() => setConfirming(false)}>
          Annuler
        </Button>
      </Modal>
    </div>
  );
}
