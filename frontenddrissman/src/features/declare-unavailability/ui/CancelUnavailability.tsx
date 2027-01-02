"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, cancelUnavailability, toApiError } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button } from "@/shared/ui";

/** cancelUnavailability – GER-012. L'absence d'un moniteur reste dans l'historique, marquée annulée. */
export function CancelUnavailability({ id, label, about }: { id: string; label: string; about: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function cancel() {
    setPending(true);
    setError(null);
    try {
      await cancelUnavailability({ path: { unavailabilityId: id } });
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
      <Button variant="tertiary" loading={pending} disabled={!hydrated} onClick={() => void cancel()} aria-label={`${label} : ${about}`}>
        {label}
      </Button>
    </div>
  );
}
