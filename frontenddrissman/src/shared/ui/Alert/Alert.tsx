import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/shared/lib";
import styles from "./Alert.module.css";

export type AlertVariant = "success" | "error" | "warning" | "info";

export type AlertProps = {
  variant: AlertVariant;
  title?: string;
  children?: ReactNode;
  /** Si fourni, affiche un bouton « Fermer ». */
  onDismiss?: () => void;
  className?: string;
};

const ICONS = { success: CircleCheck, error: CircleAlert, warning: TriangleAlert, info: Info } as const;

/** Message en ligne. L'erreur est annoncée tout de suite (role="alert"), les autres poliment (role="status"). */
export function Alert({ variant, title, children, onDismiss, className }: AlertProps) {
  const Icon = ICONS[variant];
  return (
    <div role={variant === "error" ? "alert" : "status"} className={cx(styles.alert, styles[variant], className)}>
      <Icon className={styles.icon} size={20} aria-hidden="true" focusable="false" />
      <div className={styles.body}>
        {title ? <p className={styles.title}>{title}</p> : null}
        {children ? <div>{children}</div> : null}
      </div>
      {onDismiss ? (
        <button type="button" className={styles.dismiss} onClick={onDismiss} aria-label="Fermer le message">
          <X size={18} aria-hidden="true" focusable="false" />
        </button>
      ) : null}
    </div>
  );
}
