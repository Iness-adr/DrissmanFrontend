import { ChevronDown } from "lucide-react";
import type { ComponentPropsWithRef } from "react";
import { FieldShell, type FieldShellProps } from "../Field";
import styles from "./Select.module.css";

export type SelectOption = { value: string; label: string; disabled?: boolean };

export type SelectProps = Omit<ComponentPropsWithRef<"select">, "children"> &
  Pick<FieldShellProps, "label" | "help" | "error" | "validMessage"> & {
    options: SelectOption[];
    /** Première option vide (« Choisir… »), utile quand aucune valeur n'est présélectionnée. */
    placeholder?: string;
  };

/** Liste déroulante native (accessible au clavier et aux lecteurs d'écran par construction). */
export function Select({ label, help, error, validMessage, id, required, className, options, placeholder, ...selectProps }: SelectProps) {
  return (
    <FieldShell label={label} help={help} error={error} validMessage={validMessage} required={required} id={id} className={className}>
      {control => (
        <span className={styles.wrapper}>
          <select {...selectProps} {...control} required={required} className={styles.select}>
            {placeholder ? (
              <option value="" disabled={required}>
                {placeholder}
              </option>
            ) : null}
            {options.map(option => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown className={styles.chevron} size={18} aria-hidden="true" focusable="false" />
        </span>
      )}
    </FieldShell>
  );
}
