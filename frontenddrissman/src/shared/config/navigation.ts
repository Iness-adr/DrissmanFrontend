import type { Role } from "@/shared/api";
import { isPhaseEnabled, type Phase } from "./phases";

export type NavigationEntry = { slug: string; label: string; phase: Phase };
export type Space = { path: string; label: string; items: readonly NavigationEntry[] };

/** Un espace par rôle du contrat ; entrées tirées du document d'arborescence (§5.3). */
export const SPACES: Readonly<Record<Role, Space>> = {
  ELEVE: {
    path: "/eleve",
    label: "Élève",
    items: [
      { slug: "inscriptions", label: "Mes inscriptions", phase: "MVP" },
      { slug: "planning", label: "Mon planning", phase: "MVP" },
      { slug: "paiements", label: "Paiements", phase: "MVP" },
      { slug: "theorie", label: "Cours théoriques", phase: "APRES_MVP" },
      { slug: "pratique", label: "Progression pratique", phase: "APRES_MVP" },
      { slug: "resultats", label: "Résultats d’examen", phase: "SEMESTRE_2" }
    ]
  },
  MONITEUR: {
    path: "/moniteur",
    label: "Moniteur",
    items: [
      { slug: "planning", label: "Mon planning", phase: "MVP" },
      { slug: "quotas", label: "Quotas des élèves", phase: "MVP" },
      { slug: "avis", label: "Avis d’aptitude", phase: "APRES_MVP" }
    ]
  },
  SECRETAIRE: {
    path: "/secretaire",
    label: "Secrétariat",
    items: [
      { slug: "dossiers", label: "Dossiers d’inscription", phase: "MVP" },
      { slug: "justificatifs", label: "Justificatifs d’absence", phase: "MVP" },
      { slug: "theorie", label: "Contenu théorique", phase: "APRES_MVP" }
    ]
  },
  GERANT: {
    path: "/gerant",
    label: "Gérant",
    items: [
      // mode maquette : « Finances » (contrat : APRES_MVP) est affiché.
      { slug: "finances", label: "Finances", phase: "MVP" },
      { slug: "planning", label: "Planning du site", phase: "MVP" },
      { slug: "flotte", label: "Véhicules", phase: "MVP" },
      { slug: "offres", label: "Offres", phase: "MVP" },
      { slug: "inscriptions", label: "Inscriptions", phase: "MVP" },
      { slug: "personnel", label: "Personnel", phase: "MVP" },
      { slug: "examens", label: "Sessions d’examen", phase: "SEMESTRE_2" }
    ]
  },
  SUPER_GERANT: {
    path: "/super-gerant",
    label: "Super-gérant",
    items: [
      { slug: "sites", label: "Sites", phase: "MVP" },
      { slug: "personnel", label: "Personnel", phase: "MVP" },
      { slug: "resultats", label: "Import des résultats", phase: "SEMESTRE_2" }
    ]
  },
  SUPER_ADMIN: {
    path: "/admin",
    label: "Administration",
    items: [
      { slug: "auto-ecoles", label: "Auto-écoles", phase: "MVP" },
      { slug: "roles", label: "Utilisateurs", phase: "MVP" },
      // mode maquette : modération (contrat : SEMESTRE_2) et commissions (APRES_MVP) sont affichées.
      { slug: "moderation", label: "Modération", phase: "MVP" },
      { slug: "commissions", label: "Commissions", phase: "MVP" },
      { slug: "litiges", label: "Litiges", phase: "SEMESTRE_2" }
    ]
  }
};

/** Entrées de menu dont la phase est active. */
export function menuFor(role: Role): NavigationEntry[] {
  return SPACES[role].items.filter(item => isPhaseEnabled(item.phase));
}

/** Entrée active correspondant à l'adresse, sinon undefined (la page répond alors 404). */
export function findEntry(role: Role, slug: string): NavigationEntry | undefined {
  return menuFor(role).find(item => item.slug === slug);
}
