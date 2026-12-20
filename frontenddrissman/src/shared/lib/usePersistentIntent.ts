"use client";

import { useState } from "react";
import { createStoredIntent, type StoredIdempotencyIntent } from "./idempotency";

/** Intention stable pendant la vie du composant, et au-delà : la clé est gardée par `storageKey`. */
export function usePersistentIntent(storageKey: string): StoredIdempotencyIntent {
  const [intent] = useState(() => createStoredIntent(storageKey));
  return intent;
}
