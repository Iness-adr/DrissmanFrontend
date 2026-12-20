import type { ComponentPropsWithRef } from "react";
import { cx } from "@/shared/lib";
import styles from "./Field.module.css";
import { FieldShell, type FieldShellProps } from "./FieldShell";

export type FieldProps = Omit<ComponentPropsWithRef<"input">, "children"> & Pick<FieldShellProps, "label" | "help" | "error" | "validMessage">;

/** Champ de saisie : libellé, aide, erreur et états focus, désactivé et valide. */
export function Field({ label, help, error, validMessage, id, required, className, ...inputProps }: FieldProps) {
  return (
    <FieldShell label={label} help={help} error={error} validMessage={validMessage} required={required} id={id} className={className}>
      {control => <input {...inputProps} {...control} required={required} className={cx(styles.control)} />}
    </FieldShell>
  );
}
