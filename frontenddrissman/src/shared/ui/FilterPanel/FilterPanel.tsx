"use client";

import { ChevronDown, Funnel } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { cx } from "@/shared/lib";
import styles from "./FilterPanel.module.css";

/**
 * Repli des filtres sur petit écran, pour montrer les résultats sans défiler. Sur grand écran, et sans
 * JavaScript, les filtres sont toujours affichés (règle CSS `scripting`, sans saut de mise en page).
 */
export function FilterPanel({ children, className }: { children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={cx(styles.panel, open && styles.open, className)}>
      <button type="button" className={styles.toggle} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <Funnel size={18} aria-hidden="true" focusable="false" />
        {open ? "Masquer les filtres" : "Afficher les filtres"}
        <ChevronDown size={18} aria-hidden="true" focusable="false" className={styles.chevron} />
      </button>
      <div id={id} className={styles.content}>
        {children}
      </div>
    </div>
  );
}
