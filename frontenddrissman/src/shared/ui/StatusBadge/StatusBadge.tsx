import { getStatusDefinition } from "@/shared/theme";
import styles from "./StatusBadge.module.css";

export type StatusBadgeProps = {
  /** Valeur d'énumération du contrat (ex. « ACTIVE », « PENDING »). */
  status: string;
  className?: string;
};

/**
 * Badge de statut : icône + libellé, jamais la couleur seule (CLAUDE.md §5).
 * Une valeur inconnue du contrat donne un badge neutre « Statut inconnu ».
 */
export function StatusBadge({ status, className }: StatusBadgeProps) {
  const { label, tone, icon: Icon } = getStatusDefinition(status);
  return (
    <span className={[styles.badge, styles[tone], className].filter(Boolean).join(" ")} data-tone={tone}>
      <Icon className={styles.icon} size={16} strokeWidth={2} aria-hidden="true" focusable="false" />
      <span>{label}</span>
    </span>
  );
}
