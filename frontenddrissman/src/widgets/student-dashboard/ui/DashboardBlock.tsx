import Link from "next/link";
import type { ReactNode } from "react";
import { Alert, EmptyState } from "@/shared/ui";
import styles from "./DashboardBlock.module.css";

export type DashboardBlockProps = {
  id: string;
  title: string;
  /** Lien « voir tout » vers l'écran détaillé. */
  href?: string;
  hrefLabel?: string;
  /** Lecture en échec : le bloc le dit, le reste du tableau de bord reste affiché. */
  failed?: boolean;
  /** Pas de donnée : message d'état vide (aucune valeur inventée). */
  empty?: { title: string; description?: string } | undefined;
  children?: ReactNode;
};

/** Bloc de tableau de bord avec ses trois états : contenu, vide, erreur. Le chargement est assuré par `loading.tsx`. */
export function DashboardBlock({ id, title, href, hrefLabel, failed = false, empty, children }: DashboardBlockProps) {
  return (
    <section className={styles.block} aria-labelledby={id}>
      <header className={styles.head}>
        <h2 id={id}>{title}</h2>
        {href ? <Link href={href}>{hrefLabel ?? "Voir tout"}</Link> : null}
      </header>
      {failed ? <Alert variant="error">Ces informations n’ont pas pu être chargées. Actualisez la page dans un instant.</Alert> : empty ? <EmptyState title={empty.title} {...(empty.description ? { description: empty.description } : {})} /> : children}
    </section>
  );
}
