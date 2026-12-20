import type { CSSProperties } from "react";
import { cx } from "@/shared/lib";
import styles from "./Skeleton.module.css";

export type SkeletonProps = {
  variant?: "text" | "rect" | "circle";
  /** Largeur CSS (ex. « 12rem », « 100% »). */
  width?: string;
  /** Hauteur CSS ; par défaut selon la variante. */
  height?: string;
  className?: string;
};

/**
 * Emplacement grisé pendant un chargement. Décoratif (aria-hidden) : le conteneur de la zone qui charge
 * porte `aria-busy="true"` et, si besoin, un texte masqué « Chargement… ».
 */
export function Skeleton({ variant = "text", width, height, className }: SkeletonProps) {
  const style: CSSProperties = { width, height };
  return <span aria-hidden="true" className={cx(styles.skeleton, styles[variant], className)} style={style} />;
}
