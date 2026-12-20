"use client";

import { CircleAlert, FileText, Trash2, Upload } from "lucide-react";
import { useId, useRef, useState, type DragEvent } from "react";
import { cx } from "@/shared/lib";
import styles from "./FileUpload.module.css";
import { describeAccept, formatBytes, problemMessage, validateFile } from "./validate";

export type FileUploadProps = {
  label: string;
  /** Types acceptés (MIME ou extensions). */
  accept: string[];
  /** Taille maximale par fichier, en octets. */
  maxSizeBytes: number;
  multiple?: boolean;
  /** Nombre maximal de fichiers conservés quand `multiple` est vrai. */
  maxFiles?: number;
  help?: string;
  disabled?: boolean;
  /** Appelé avec la liste complète des fichiers valides après chaque ajout ou retrait. */
  onChange: (files: File[]) => void;
};

/**
 * Dépôt de fichiers : type et taille sont contrôlés dans le navigateur (le serveur contrôle de nouveau),
 * les refus sont expliqués en français fichier par fichier. Fonctionne au clavier : le vrai champ
 * <input type="file"> reste focusable et s'ouvre avec Entrée ou Espace.
 */
export function FileUpload({ label, accept, maxSizeBytes, multiple = false, maxFiles, help, disabled = false, onChange }: FileUploadProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const rule = { accept, maxSizeBytes };
  const limit = multiple ? (maxFiles ?? Number.POSITIVE_INFINITY) : 1;

  function addFiles(candidates: File[]) {
    const accepted: File[] = [];
    const messages: string[] = [];
    for (const file of candidates) {
      const problem = validateFile(file, rule);
      if (problem) messages.push(problemMessage(file, problem, rule));
      else accepted.push(file);
    }
    // Sans `multiple`, le nouveau fichier remplace l'ancien ; sinon on complète jusqu'à la limite.
    let next = multiple ? [...files, ...accepted] : accepted.slice(0, 1).length > 0 ? accepted.slice(0, 1) : files;
    if (next.length > limit) {
      for (const file of next.slice(limit)) messages.push(`« ${file.name} » : nombre maximal de fichiers atteint (${limit}).`);
      next = next.slice(0, limit);
    }
    setErrors(messages);
    // On ne notifie que si un fichier valide a été ajouté : un refus ne change pas la sélection.
    if (accepted.length > 0) {
      setFiles(next);
      onChange(next);
    }
  }

  function removeFile(index: number) {
    const next = files.filter((_, position) => position !== index);
    setFiles(next);
    setErrors([]);
    onChange(next);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    addFiles(Array.from(event.dataTransfer.files));
  }

  const helpId = `${id}-help`;
  const errorId = `${id}-errors`;

  return (
    <div className={styles.upload}>
      <p className={styles.label} id={`${id}-label`}>
        {label}
      </p>
      <div
        className={cx(styles.dropzone, dragging && styles.dragging, disabled && styles.disabled, errors.length > 0 && styles.hasError)}
        onDragOver={event => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          ref={inputRef}
          id={id}
          type="file"
          className={styles.input}
          accept={accept.join(",")}
          multiple={multiple}
          disabled={disabled}
          aria-labelledby={`${id}-label`}
          aria-describedby={[helpId, errors.length > 0 ? errorId : null].filter(Boolean).join(" ")}
          onChange={event => {
            addFiles(Array.from(event.target.files ?? []));
            // Permet de choisir de nouveau le même fichier après l'avoir retiré.
            event.target.value = "";
          }}
        />
        <label htmlFor={id} className={styles.prompt}>
          <Upload size={28} strokeWidth={1.5} aria-hidden="true" focusable="false" />
          <span>
            <span className={styles.action}>Choisir {multiple ? "des fichiers" : "un fichier"}</span> ou le déposer ici
          </span>
        </label>
        <p id={helpId} className={styles.help}>
          {help ? `${help} ` : ""}Formats : {describeAccept(accept)}. Taille maximale : {formatBytes(maxSizeBytes)}.
        </p>
      </div>

      <div id={errorId} role={errors.length > 0 ? "alert" : undefined}>
        {errors.length > 0 ? (
          <ul className={styles.errors}>
            {errors.map(message => (
              <li key={message}>
                <CircleAlert size={16} aria-hidden="true" focusable="false" />
                <span>{message}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {files.length > 0 ? (
        <ul className={styles.files} aria-label="Fichiers sélectionnés">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`} className={styles.file}>
              <FileText size={20} aria-hidden="true" focusable="false" />
              <span className={styles.fileName}>{file.name}</span>
              <span className={styles.fileSize}>{formatBytes(file.size)}</span>
              <button type="button" className={styles.remove} onClick={() => removeFile(index)} aria-label={`Retirer ${file.name}`}>
                <Trash2 size={18} aria-hidden="true" focusable="false" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
