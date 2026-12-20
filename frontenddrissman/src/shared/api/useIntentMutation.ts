"use client";

import { useCallback, useRef, useState } from "react";
import { usePersistentIntent, type IdempotencyIntent } from "@/shared/lib";
import { ApiError, isTransient, toApiError } from "./errors";

/**
 * Exécute une écriture qui exige `Idempotency-Key`, avec une clé par intention de l'utilisateur :
 * conservée après un échec transitoire (réseau, 5xx) ou un rechargement, renouvelée après un refus définitif
 * du serveur, effacée après un succès. Un second clic pendant l'exécution est ignoré.
 */
export function useIntentMutation<Input, Output>(storageKey: string, run: (input: Input, intent: IdempotencyIntent) => Promise<Output>) {
  const intent = usePersistentIntent(storageKey);
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const execute = useCallback(
    async (input: Input): Promise<Output | undefined> => {
      if (busy.current) return undefined;
      busy.current = true;
      setPending(true);
      setError(null);
      try {
        const result = await run(input, intent);
        intent.clear();
        return result;
      } catch (caught) {
        const apiError = caught instanceof ApiError ? caught : toApiError(undefined, 0);
        if (!isTransient(apiError)) intent.renew();
        setError(apiError);
        return undefined;
      } finally {
        busy.current = false;
        setPending(false);
      }
    },
    [intent, run]
  );

  return { execute, pending, error, reset: () => setError(null) };
}
