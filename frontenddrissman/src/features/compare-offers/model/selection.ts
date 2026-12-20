"use client";

import { useSyncExternalStore } from "react";
import { cleanOfferIds } from "./ids";

const KEY = "drissman.compare";
const listeners = new Set<() => void>();

function readRaw(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function writeSelection(ids: string[]): void {
  try {
    localStorage.setItem(KEY, cleanOfferIds(ids).join(","));
  } catch {
    // Stockage refusé (navigation privée) : la sélection reste dans l'adresse du comparateur.
  }
  for (const listener of listeners) listener();
}

export function readSelection(): string[] {
  return cleanOfferIds(readRaw());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useSelection(): string[] {
  return cleanOfferIds(useSyncExternalStore(subscribe, readRaw, () => ""));
}
