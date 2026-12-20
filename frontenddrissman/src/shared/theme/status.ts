import {
  Archive,
  Ban,
  Calendar,
  CircleCheck,
  CircleDashed,
  CirclePause,
  CircleX,
  Clock,
  FilePen,
  Hourglass,
  Loader,
  TriangleAlert,
  Undo2,
  type LucideIcon
} from "lucide-react";

/**
 * Table « valeur du contrat → rendu » (PDF d'arborescence §8.2, charte §statuts).
 * Un statut n'est jamais indiqué par la couleur seule : chaque entrée porte un libellé et une icône.
 * La couleur est une « tonalité » de la charte ; StatusBadge la traduit en variables CSS (--status-*).
 */

export type StatusTone =
  | "active"
  | "validated"
  | "pending"
  | "in-progress"
  | "refused"
  | "rejected"
  | "action-required"
  | "suspended"
  | "expired"
  | "archived"
  | "neutral";

export type StatusDefinition = {
  /** Libellé français affiché. */
  label: string;
  tone: StatusTone;
  icon: LucideIcon;
  /**
   * « direct » : valeur couverte par le tableau 8.2 du PDF.
   * « proposal » : proposition du PDF (à valider) ou valeur du contrat absente du PDF, voir docs/DECISIONS.md.
   */
  origin: "direct" | "proposal";
};

const direct = (label: string, tone: StatusTone, icon: LucideIcon): StatusDefinition => ({ label, tone, icon, origin: "direct" });
const proposal = (label: string, tone: StatusTone, icon: LucideIcon): StatusDefinition => ({ label, tone, icon, origin: "proposal" });

export const STATUS_TABLE = {
  // Tableau 8.2, première partie : valeurs couvertes par la charte.
  ACTIVE: direct("Actif", "active", CircleCheck),
  COMPLETE: direct("Validé", "validated", CircleCheck),
  SUCCEEDED: direct("Validé", "validated", CircleCheck),
  PENDING: direct("En attente", "pending", Clock),
  UNDER_REVIEW: direct("En cours d'examen", "pending", Clock),
  SUBMITTED: direct("Soumis", "pending", Clock),
  PENDING_REVIEW: direct("En attente de relecture", "pending", Clock),
  IN_PROGRESS: direct("En cours", "in-progress", Loader),
  REFUSED: direct("Refusé", "refused", CircleX),
  REJECTED: direct("Rejeté", "rejected", Ban),
  INCOMPLETE: direct("Incomplet", "action-required", TriangleAlert),
  RETURNED: direct("Renvoyé pour correction", "action-required", TriangleAlert),
  OVERDUE: direct("En retard", "action-required", TriangleAlert),
  SUSPENDED: direct("Suspendu", "suspended", CirclePause),
  EXPIRED: direct("Expiré", "expired", Hourglass),
  ARCHIVED: direct("Archivé", "archived", Archive),
  WITHDRAWN: direct("Retiré", "archived", Archive),

  // Tableau 8.2, « Proposition » : valeurs du contrat que la charte ne couvre pas.
  DRAFT: proposal("Brouillon", "neutral", FilePen),
  PLANNED: proposal("Planifié", "neutral", Calendar),
  DUE: proposal("À payer", "neutral", CircleDashed),
  DEACTIVATED: proposal("Désactivé", "neutral", CircleDashed),
  FAILED: proposal("Échoué", "rejected", CircleX),
  ABSENT: proposal("Absent", "rejected", CircleX),
  CANCELLED: proposal("Annulé", "archived", Archive),
  TERMINATED: proposal("Résilié", "archived", Archive),
  REFUNDED: proposal("Remboursé", "archived", Undo2),
  COMPLETED: proposal("Terminé", "validated", CircleCheck),
  PAID: proposal("Payé", "validated", CircleCheck),
  PUBLISHED: proposal("Publié", "validated", CircleCheck),

  // Valeurs du contrat absentes du PDF : propositions de ce projet (docs/DECISIONS.md).
  VALID: proposal("Valide", "validated", CircleCheck),
  INACTIVE: proposal("Inactif", "neutral", CircleDashed),
  REQUESTED: proposal("Demandé", "pending", Clock),
  APPROVED: proposal("Approuvé", "validated", CircleCheck),
  AMENDMENT_ISSUED: proposal("Avenant émis", "in-progress", Loader),
  ACCEPTED: proposal("Accepté", "validated", CircleCheck),
  EFFECTIVE: proposal("En vigueur", "active", CircleCheck),
  DECLINED: proposal("Décliné", "refused", CircleX),
  RECORDED: proposal("Enregistrée", "neutral", CircleDashed),
  AWAITING_JUSTIFICATION: proposal("Justificatif attendu", "action-required", TriangleAlert),
  JUSTIFICATION_SUBMITTED: proposal("Justificatif soumis", "pending", Clock),
  JUSTIFIED: proposal("Justifiée", "validated", CircleCheck),
  JUSTIFICATION_REJECTED: proposal("Justificatif refusé", "refused", CircleX),
  AWAITING_VERIFICATION: proposal("En attente de vérification", "pending", Clock),
  REPORTED: proposal("Signalé", "action-required", TriangleAlert),
  HIDDEN: proposal("Masqué", "archived", Archive),
  OPEN: proposal("Ouvert", "in-progress", Loader),
  RESOLVED: proposal("Résolu", "validated", CircleCheck)
} as const satisfies Record<string, StatusDefinition>;

export type KnownStatus = keyof typeof STATUS_TABLE;

/** Rendu d'une valeur inconnue du contrat : neutre, sans afficher la valeur technique (CLAUDE.md §4). */
export const UNKNOWN_STATUS: StatusDefinition = { label: "Statut inconnu", tone: "neutral", icon: CircleDashed, origin: "proposal" };

export function isKnownStatus(value: string): value is KnownStatus {
  return Object.hasOwn(STATUS_TABLE, value);
}

export function getStatusDefinition(value: string): StatusDefinition {
  return isKnownStatus(value) ? STATUS_TABLE[value] : UNKNOWN_STATUS;
}
