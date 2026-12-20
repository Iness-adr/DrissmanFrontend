import { Check, CircleAlert } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cx } from "@/shared/lib";
import styles from "./Field.module.css";

/** Attributs à poser sur le contrôle pour le relier à son libellé et à ses messages. */
export type FieldControlProps = {
  id: string;
  "aria-describedby": string | undefined;
  "aria-invalid": true | undefined;
};

export type FieldShellProps = {
  label: string;
  /** Texte d'aide, toujours affiché sous le champ. */
  help?: string;
  /** Message d'erreur (venant du contrat, déjà en français) : prioritaire sur « valid ». */
  error?: string;
  /** Message de validation, affiché avec une coche quand le champ est valide. */
  validMessage?: string;
  required?: boolean;
  id?: string;
  className?: string;
  children: (control: FieldControlProps) => ReactNode;
};

/** Libellé + contrôle + aide + erreur : base commune de Field, Select et Checkbox. */
export function FieldShell({ label, help, error, validMessage, required, id, className, children }: FieldShellProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const helpId = help ? `${controlId}-help` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const validId = !error && validMessage ? `${controlId}-valid` : undefined;
  const describedBy = [helpId, errorId, validId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cx(styles.field, error && styles.hasError, validId && styles.isValid, className)}>
      <label htmlFor={controlId} className={styles.label}>
        {label}
        {required ? (
          <span className={styles.required} aria-hidden="true">
            {" "}
            *
          </span>
        ) : null}
      </label>
      {children({ id: controlId, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {help ? (
        <p id={helpId} className={styles.help}>
          {help}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error}>
          <CircleAlert size={16} aria-hidden="true" focusable="false" />
          <span>{error}</span>
        </p>
      ) : null}
      {validId ? (
        <p id={validId} className={styles.valid}>
          <Check size={16} aria-hidden="true" focusable="false" />
          <span>{validMessage}</span>
        </p>
      ) : null}
    </div>
  );
}
