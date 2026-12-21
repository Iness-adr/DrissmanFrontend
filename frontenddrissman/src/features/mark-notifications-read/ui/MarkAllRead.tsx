"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, markAllNotificationsRead, toApiError } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button } from "@/shared/ui";

export function MarkAllRead() {
  const router = useRouter();
  const hydrated = useHydrated();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function run() {
    setPending(true);
    setError(null);
    try {
      // maquette-only : absent du contrat officiel
      await markAllNotificationsRead();
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      {error ? <ApiErrorPanel error={error} /> : null}
      <Button variant="tertiary" onClick={() => void run()} loading={pending} disabled={!hydrated}>
        Tout marquer comme lu
      </Button>
    </div>
  );
}
