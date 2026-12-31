import { notFound } from "next/navigation";
import type { Role } from "@/shared/api";
import { findEntry, SPACES } from "@/shared/config";
import { EmptyState } from "@/shared/ui";

/** Accueil provisoire d'un espace. */
export function SpaceHomePage({ role }: { role: Role }) {
  return (
    <>
      <h1>Espace {SPACES[role].label}</h1>
      <EmptyState title="Bientôt disponible" description="Le tableau de bord de cet espace sera construit prochainement." />
    </>
  );
}

/** Page provisoire d'une entrée de menu ; 404 si elle n'existe pas ou si son écran n'est pas actif. */
export function SpaceSectionPage({ role, section }: { role: Role; section: string }) {
  const entry = findEntry(role, section);
  if (!entry) notFound();
  return (
    <>
      <h1>{entry.label}</h1>
      <EmptyState title="Bientôt disponible" description="Cet écran sera construit prochainement." />
    </>
  );
}
