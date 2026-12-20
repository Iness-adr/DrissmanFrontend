import { Inbox, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./EmptyState.module.css";

export type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: LucideIcon;
  /** Action proposée (ex. un bouton principal « Ajouter un site »). */
  action?: ReactNode;
};

/** Liste ou zone sans contenu : dit ce qui manque et propose la suite. */
export function EmptyState({ title, description, icon: Icon = Inbox, action }: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      <Icon className={styles.icon} size={40} strokeWidth={1.5} aria-hidden="true" focusable="false" />
      <h3 className={styles.title}>{title}</h3>
      {description ? <p className={styles.description}>{description}</p> : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
