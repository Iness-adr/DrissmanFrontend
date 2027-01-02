import type { Role } from "@/shared/api";
import type { Phase } from "./phases";

/**
 * `enabled` : l'écran existe et s'affiche. Une entrée inactive est absente du menu et répond 404.
 * L'état de chaque fonction est tenu dans docs/ETAT-DES-FONCTIONS.md.
 */
export type NavigationEntry = { slug: string; label: string; phase: Phase; enabled: boolean };
export type Space = { path: string; label: string; items: readonly NavigationEntry[] };

/** Un espace par rôle du contrat ; entrées tirées du document d'arborescence (§5.3). */
export const SPACES: Readonly<Record<Role, Space>> = {
  ELEVE: {
    path: "/eleve",
    label: "Élève",
    items: [
      { slug: "inscriptions", label: "Mes inscriptions", phase: "MVP", enabled: true },
      { slug: "planning", label: "Mon planning", phase: "MVP", enabled: true },
      { slug: "disponibilites", label: "Mes disponibilités", phase: "MVP", enabled: true },
      { slug: "paiements", label: "Paiements", phase: "MVP", enabled: true },
      { slug: "theorie", label: "Cours théoriques", phase: "APRES_MVP", enabled: false },
      { slug: "pratique", label: "Progression pratique", phase: "APRES_MVP", enabled: false },
      { slug: "resultats", label: "Résultats d’examen", phase: "SEMESTRE_2", enabled: false }
    ]
  },
  MONITEUR: {
    path: "/moniteur",
    label: "Moniteur",
    items: [
      { slug: "planning", label: "Mon planning", phase: "MVP", enabled: true },
      { slug: "quotas", label: "Mes élèves", phase: "MVP", enabled: true },
      { slug: "disponibilites", label: "Mes disponibilités", phase: "MVP", enabled: true },
      { slug: "avis", label: "Avis d’aptitude", phase: "APRES_MVP", enabled: false }
    ]
  },
  SECRETAIRE: {
    path: "/secretaire",
    label: "Secrétariat",
    items: [
      { slug: "dossiers", label: "Dossiers d’inscription", phase: "MVP", enabled: true },
      { slug: "theorie", label: "Contenu théorique", phase: "APRES_MVP", enabled: false }
    ]
  },
  GERANT: {
    path: "/gerant",
    label: "Gérant",
    items: [
      { slug: "finances", label: "Suivi des paiements", phase: "APRES_MVP", enabled: true },
      { slug: "planning", label: "Planning du site", phase: "MVP", enabled: true },
      { slug: "absences", label: "Absences", phase: "MVP", enabled: true },
      { slug: "flotte", label: "Véhicules", phase: "MVP", enabled: true },
      { slug: "offres", label: "Offres", phase: "MVP", enabled: true },
      { slug: "inscriptions", label: "Inscriptions", phase: "MVP", enabled: true },
      { slug: "personnel", label: "Personnel", phase: "MVP", enabled: true },
      { slug: "site", label: "Fiche du site", phase: "MVP", enabled: true },
      { slug: "examens", label: "Sessions d’examen", phase: "SEMESTRE_2", enabled: false }
    ]
  },
  SUPER_GERANT: {
    path: "/super-gerant",
    label: "Super-gérant",
    items: [
      { slug: "sites", label: "Sites", phase: "MVP", enabled: true },
      { slug: "personnel", label: "Personnel", phase: "MVP", enabled: true },
      { slug: "flotte", label: "Flotte de véhicules", phase: "MVP", enabled: true },
      { slug: "resultats", label: "Import des résultats", phase: "SEMESTRE_2", enabled: false }
    ]
  },
  SUPER_ADMIN: {
    path: "/admin",
    label: "Administration",
    items: [
      { slug: "auto-ecoles", label: "Auto-écoles", phase: "MVP", enabled: true },
      { slug: "roles", label: "Utilisateurs", phase: "MVP", enabled: true },
      { slug: "pieces", label: "Pièces exigées", phase: "MVP", enabled: true },
      { slug: "moderation", label: "Modération", phase: "SEMESTRE_2", enabled: true },
      { slug: "commissions", label: "Commissions", phase: "APRES_MVP", enabled: true },
      { slug: "litiges", label: "Litiges", phase: "SEMESTRE_2", enabled: false }
    ]
  }
};

/** Entrées de menu dont l'écran est actif. */
export function menuFor(role: Role): NavigationEntry[] {
  return SPACES[role].items.filter(item => item.enabled);
}

/** Entrée active correspondant à l'adresse, sinon undefined (la page répond alors 404). */
export function findEntry(role: Role, slug: string): NavigationEntry | undefined {
  return menuFor(role).find(item => item.slug === slug);
}
