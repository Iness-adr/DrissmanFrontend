import { CircleAlert } from "lucide-react";
import { useId, type ComponentPropsWithRef } from "react";
import { cx } from "@/shared/lib";
import styles from "./Checkbox.module.css";

export type CheckboxProps = Omit<ComponentPropsWithRef<"input">, "type" | "children"> & {
  label: string;
  help?: string;
  error?: string;
};

/** Case à cocher native, libellé cliquable, aide et erreur reliées par aria-describedby. */
export function Checkbox({ label, help, error, id, className, ...inputProps }: CheckboxProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const helpId = help ? `${controlId}-help` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [helpId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cx(styles.checkbox, className)}>
      <div className={styles.row}>
        <input {...inputProps} id={controlId} type="checkbox" className={styles.input} aria-describedby={describedBy} aria-invalid={error ? true : undefined} />
        <label htmlFor={controlId} className={styles.label}>
          {label}
        </label>
      </div>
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
    </div>
  );
}
