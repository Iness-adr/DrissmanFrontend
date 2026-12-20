"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import styles from "./Modal.module.css";

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Boutons d'action en bas (ex. Annuler / Confirmer). Un seul bouton principal. */
  footer?: ReactNode;
};

/**
 * Fenêtre modale basée sur l'élément natif <dialog> : piège de focus, fermeture par Échap, retour du
 * focus à l'élément qui l'a ouverte et inertie du reste de la page sont fournis par le navigateur.
 */
export function Modal({ open, onClose, title, children, footer }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    } else if (!open && dialog.open) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      // Échap : le navigateur déclenche « cancel » ; on laisse l'état parent décider de la fermeture.
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
      // Un clic sur le fond (l'élément <dialog> lui-même, hors du contenu) ferme la fenêtre.
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.panel}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Fermer la fenêtre">
            <X size={20} aria-hidden="true" focusable="false" />
          </button>
        </header>
        <div className={styles.content}>{children}</div>
        {footer ? <footer className={styles.footer}>{footer}</footer> : null}
      </div>
    </dialog>
  );
}
