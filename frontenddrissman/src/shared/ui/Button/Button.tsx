import { LoaderCircle } from "lucide-react";
import type { ComponentPropsWithRef } from "react";
import { cx } from "@/shared/lib";
import styles from "./Button.module.css";

export type ButtonProps = ComponentPropsWithRef<"button"> & {
  /**
   * « primary » (orange) : l'action principale de la zone, UN SEUL par zone (CLAUDE.md §5).
   * « secondary » (bleu) : action importante secondaire. « tertiary » : action discrète.
   */
  variant?: "primary" | "secondary" | "tertiary";
  /** Désactive le bouton et affiche un indicateur ; le libellé reste lisible. */
  loading?: boolean;
  fullWidth?: boolean;
};

export function Button({ variant = "secondary", loading = false, fullWidth = false, type = "button", disabled, className, children, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(styles.button, styles[variant], fullWidth && styles.fullWidth, className)}
    >
      {loading ? <LoaderCircle className={styles.spinner} size={18} aria-hidden="true" focusable="false" /> : null}
      {children}
    </button>
  );
}
