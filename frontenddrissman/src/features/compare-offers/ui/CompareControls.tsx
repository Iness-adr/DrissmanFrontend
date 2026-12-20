"use client";

import { Check, Plus, Scale } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { useHydrated } from "@/shared/lib";
import { Button } from "@/shared/ui";
import { comparisonHref, MAX_COMPARED } from "../model/ids";
import { useSelection, writeSelection } from "../model/selection";
import styles from "./CompareControls.module.css";

export function CompareButton({ offerId, offerName }: { offerId: string; offerName: string }) {
  const hydrated = useHydrated();
  const selection = useSelection();
  const selected = selection.includes(offerId);
  const full = !selected && selection.length >= MAX_COMPARED;
  return (
    <Button
      variant="tertiary"
      disabled={!hydrated || full}
      aria-pressed={selected}
      aria-label={`Comparer ${offerName}`}
      onClick={() => writeSelection(selected ? selection.filter(id => id !== offerId) : [...selection, offerId])}
    >
      {selected ? <Check size={18} aria-hidden="true" focusable="false" /> : <Plus size={18} aria-hidden="true" focusable="false" />}
      {selected ? "Ajoutée" : full ? `${MAX_COMPARED} offres au plus` : "Comparer"}
    </Button>
  );
}

/** Rappel de la sélection, avec le lien vers le comparateur. */
export function CompareBar() {
  const selection = useSelection();
  if (selection.length === 0) return null;
  return (
    <p className={styles.bar} role="status">
      <Scale size={18} aria-hidden="true" focusable="false" />
      {selection.length} offre{selection.length > 1 ? "s" : ""} à comparer
      <Link href={comparisonHref(selection)}>Ouvrir le comparateur</Link>
    </p>
  );
}

/** Sur le comparateur, l'adresse fait foi : la sélection du navigateur la suit. */
export function SyncSelection({ offerIds }: { offerIds: string[] }) {
  const joined = offerIds.join(",");
  useEffect(() => {
    if (joined) writeSelection(joined.split(","));
  }, [joined]);
  return null;
}

/** Retire une offre : met à jour la sélection puis l'adresse. */
export function RemoveFromComparison({ offerId, offerIds, offerName }: { offerId: string; offerIds: string[]; offerName: string }) {
  const rest = offerIds.filter(id => id !== offerId);
  return (
    <Link href={comparisonHref(rest)} aria-label={`Retirer ${offerName}`} onClick={() => writeSelection(rest)}>
      Retirer
    </Link>
  );
}
