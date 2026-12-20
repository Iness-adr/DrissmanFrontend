"use client";

import { useRouter } from "next/navigation";
import { useIntentMutation } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button } from "@/shared/ui";
import { requestQuote } from "../api/createQuote";

/** « Obtenir mon devis » : crée le devis puis recharge la page avec son identifiant (relecture sûre). */
export function RequestQuote({ offerId, siteId }: { offerId: string; siteId: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { execute, pending, error } = useIntentMutation(`drissman:quote:${offerId}`, (id: string, intent) => requestQuote(id, intent));

  async function onClick() {
    const quote = await execute(offerId);
    if (quote) router.push(`/souscrire/${offerId}?devis=${quote.id}`);
  }

  return (
    <div>
      {error ? <ApiErrorPanel error={error} context={{ offerId, siteId }} onRetry={() => void onClick()} /> : null}
      <Button variant="primary" onClick={() => void onClick()} loading={pending} disabled={!hydrated}>
        Obtenir mon devis
      </Button>
    </div>
  );
}
