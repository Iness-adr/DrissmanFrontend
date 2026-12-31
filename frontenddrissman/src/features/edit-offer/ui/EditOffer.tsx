"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { OfferForm, type OfferFormProps } from "@/entities/offer";
import { ApiError, createOfferVersion, ifMatchHeaders, toApiError, updateDraftOffer, type Offer, type OfferInput } from "@/shared/api";

/**
 * Brouillon : `updateDraftOffer` avec `If-Match` (GER-002) ; offre retirée ou expirée : `createOfferVersion`.
 * Sur 412, « Réessayer » recharge la page : la vue réaffiche alors le formulaire avec la version actuelle.
 */
export function EditOffer({ offer, etag, baseDocuments }: { offer: Offer; etag: string | null } & Pick<OfferFormProps, "baseDocuments">) {
  const router = useRouter();
  const isDraft = offer.status === "DRAFT";
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [saved, setSaved] = useState(false);

  async function save(body: OfferInput) {
    setPending(true);
    setError(null);
    setSaved(false);
    try {
      if (isDraft) await updateDraftOffer({ path: { offerId: offer.id }, body, headers: ifMatchHeaders(etag ?? "") });
      else await createOfferVersion({ path: { offerId: offer.id }, body });
      setSaved(true);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {saved ? <p role="status">Modifications enregistrées.</p> : null}
      <OfferForm baseDocuments={baseDocuments} offer={offer} submitLabel={isDraft ? "Enregistrer les modifications" : "Créer une nouvelle version"} pending={pending} error={error} onSubmit={input => void save(input)} onRetry={() => router.refresh()} />
    </>
  );
}
