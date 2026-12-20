"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import styles from "./Tabs.module.css";

export type TabItem = {
  /** Identifiant stable de l'onglet. */
  id: string;
  label: string;
  content: ReactNode;
  disabled?: boolean;
};

export type TabsProps = {
  /** Nom accessible de la liste d'onglets. */
  label: string;
  tabs: TabItem[];
  /** Mode contrôlé. */
  value?: string;
  /** Mode non contrôlé : onglet affiché au départ (par défaut le premier actif). */
  defaultValue?: string;
  onValueChange?: (id: string) => void;
};

/** Onglets WAI-ARIA : flèches gauche/droite, Début et Fin ; l'onglet actif est dans l'ordre de tabulation. */
export function Tabs({ label, tabs, value, defaultValue, onValueChange }: TabsProps) {
  const baseId = useId();
  const firstEnabled = tabs.find(tab => !tab.disabled)?.id;
  const [internalValue, setInternalValue] = useState(defaultValue ?? firstEnabled);
  const selectedId = value ?? internalValue;
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());

  function select(id: string) {
    if (value === undefined) setInternalValue(id);
    onValueChange?.(id);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const enabled = tabs.filter(tab => !tab.disabled);
    const index = enabled.findIndex(tab => tab.id === selectedId);
    let target: TabItem | undefined;
    if (event.key === "ArrowRight") target = enabled[(index + 1) % enabled.length];
    else if (event.key === "ArrowLeft") target = enabled[(index - 1 + enabled.length) % enabled.length];
    else if (event.key === "Home") target = enabled[0];
    else if (event.key === "End") target = enabled[enabled.length - 1];
    if (!target) return;
    event.preventDefault();
    select(target.id);
    tabRefs.current.get(target.id)?.focus();
  }

  const selected = tabs.find(tab => tab.id === selectedId);

  return (
    <div className={styles.tabs}>
      <div role="tablist" aria-label={label} className={styles.list} onKeyDown={onKeyDown}>
        {tabs.map(tab => {
          const isSelected = tab.id === selectedId;
          return (
            <button
              key={tab.id}
              ref={node => {
                if (node) tabRefs.current.set(tab.id, node);
                else tabRefs.current.delete(tab.id);
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              disabled={tab.disabled}
              className={styles.tab}
              onClick={() => select(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {selected ? (
        <div role="tabpanel" id={`${baseId}-panel-${selected.id}`} aria-labelledby={`${baseId}-tab-${selected.id}`} tabIndex={0} className={styles.panel}>
          {selected.content}
        </div>
      ) : null}
    </div>
  );
}
