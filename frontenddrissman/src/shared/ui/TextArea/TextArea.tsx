import type { ComponentPropsWithRef } from "react";
import { FieldShell, type FieldShellProps } from "../Field/FieldShell";
import styles from "../Field/Field.module.css";

export type TextAreaProps = Omit<ComponentPropsWithRef<"textarea">, "children"> & Pick<FieldShellProps, "label" | "help" | "error">;

/** Zone de texte, sur la même base que Field. */
export function TextArea({ label, help, error, id, required, rows = 3, ...props }: TextAreaProps) {
  return (
    <FieldShell label={label} help={help} error={error} required={required} id={id}>
      {control => <textarea {...props} {...control} rows={rows} required={required} className={styles.control} />}
    </FieldShell>
  );
}
