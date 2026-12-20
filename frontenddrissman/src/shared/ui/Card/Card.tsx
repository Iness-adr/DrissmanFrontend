import type { ComponentPropsWithRef, ElementType } from "react";
import { cx } from "@/shared/lib";
import styles from "./Card.module.css";

export type CardProps = ComponentPropsWithRef<"div"> & {
  /** Élément HTML rendu (« section », « article »…). Par défaut « div ». */
  as?: ElementType;
  /** Carte sélectionnée : bordure bleue, en plus d'un indicateur textuel à fournir par l'appelant. */
  selected?: boolean;
};

/** Surface blanche à bordure fine et coins arrondis (charte : rayon 16 px). */
export function Card({ as: Component = "div", selected = false, className, ...rest }: CardProps) {
  return <Component {...rest} className={cx(styles.card, selected && styles.selected, className)} />;
}
