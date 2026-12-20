"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => undefined;

/**
 * Faux pendant le rendu serveur et avant l'hydratation. Sert à désactiver une commande qui ne
 * réagirait pas encore : sans cela, un clic précoce est perdu sans rien signaler.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
