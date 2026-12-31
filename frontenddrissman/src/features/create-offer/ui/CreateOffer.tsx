"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { OfferForm, type OfferFormProps } from "@/entities/offer";
import { ApiError, createOffer, toApiError, type OfferInput } from "@/shared/api";

/** createOffer – GER-001. */
// pending-decision: le contenu d'une offre (champs et échéancier) peut encore changer au contrat.
export function CreateOffer({ siteId, baseDocuments }: { siteId: string } & Pick<OfferFormProps, "baseDocuments">) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function save(body: OfferInput) {
    setPending(true);
    setError(null);
    try {
      const { data } = await createOffer({ path: { siteId }, body });
      router.push(`/gerant/offres/${data.id}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
      setPending(false);
    }
  }

  return <OfferForm baseDocuments={baseDocuments} submitLabel="Enregistrer le brouillon" pending={pending} error={error} onSubmit={input => void save(input)} onRetry={() => router.refresh()} />;
}
