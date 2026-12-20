import { CircleAlert } from "lucide-react";
import { Button } from "../Button";
import styles from "./ErrorState.module.css";

export type ErrorStateProps = {
  /** Titre en français. Par défaut un message générique : jamais de texte technique du serveur (CLAUDE.md §4). */
  title?: string;
  description?: string;
  /** Si fourni, affiche un bouton « Réessayer ». */
  onRetry?: () => void;
};

/** Zone en échec de chargement : message clair et possibilité de réessayer. */
export function ErrorState({ title = "Une erreur est survenue", description = "Nous n'avons pas pu charger ces informations. Réessayez dans un instant.", onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className={styles.error}>
      <CircleAlert className={styles.icon} size={40} strokeWidth={1.5} aria-hidden="true" focusable="false" />
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.description}>{description}</p>
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          Réessayer
        </Button>
      ) : null}
    </div>
  );
}
