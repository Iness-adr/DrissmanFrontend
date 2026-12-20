import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/shared/lib";
import { Select } from "../Select";
import styles from "./Pagination.module.css";
import { getPageWindow } from "./pageWindow";

export type PaginationProps = {
  /** Page courante, À PARTIR DE 0 comme le paramètre `page` du contrat. */
  page: number;
  /** Taille de page (paramètre `size` du contrat, 1 à 100). */
  size: number;
  /** Nombre total d'éléments (`totalItems` des réponses paginées). */
  totalItems: number;
  /** Pagination côté navigateur. */
  onPageChange?: (page: number) => void;
  /** Pagination côté serveur : adresse d'une page ; les numéros deviennent des liens explorables. */
  hrefFor?: (page: number) => string;
  /** Si fourni, affiche le choix du nombre de lignes par page. */
  onSizeChange?: (size: number) => void;
  sizeOptions?: number[];
  className?: string;
};

const DEFAULT_SIZES = [10, 20, 50, 100];

/** Navigation entre pages. Ne fait aucun découpage : la page affichée vient du serveur (CLAUDE.md §4). */
export function Pagination({ page, size, totalItems, onPageChange, hrefFor, onSizeChange, sizeOptions = DEFAULT_SIZES, className }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / size));
  const first = totalItems === 0 ? 0 : page * size + 1;
  const last = Math.min((page + 1) * size, totalItems);

  function control(target: number, label: string, content: ReactNode, options: { current?: boolean; disabled?: boolean } = {}) {
    const shared = {
      className: cx(styles.button, options.current && styles.current),
      "aria-current": options.current ? ("page" as const) : undefined,
      "aria-label": label
    };
    if (hrefFor && !options.disabled) {
      return (
        <Link href={hrefFor(target)} {...shared}>
          {content}
        </Link>
      );
    }
    return (
      <button type="button" {...shared} disabled={options.disabled} onClick={onPageChange ? () => onPageChange(target) : undefined}>
        {content}
      </button>
    );
  }

  return (
    <nav aria-label="Pagination" className={cx(styles.pagination, className)}>
      <p className={styles.summary} aria-live="polite">
        {totalItems === 0 ? "Aucun résultat" : `${first}–${last} sur ${totalItems}`}
      </p>

      {onSizeChange ? (
        <Select
          label="Lignes par page"
          className={styles.size}
          value={String(size)}
          onChange={event => onSizeChange(Number(event.target.value))}
          options={sizeOptions.map(option => ({ value: String(option), label: String(option) }))}
        />
      ) : null}

      <ul className={styles.pages}>
        <li>{control(page - 1, "Page précédente", <ChevronLeft size={18} aria-hidden="true" focusable="false" />, { disabled: page <= 0 })}</li>
        {getPageWindow(page, totalPages).map(item =>
          typeof item === "number" ? (
            <li key={item} className={styles.number}>
              {control(item, `Page ${item + 1}`, item + 1, { current: item === page })}
            </li>
          ) : (
            <li key={item} className={cx(styles.number, styles.ellipsis)} aria-hidden="true">
              …
            </li>
          )
        )}
        <li className={styles.mobileStatus} aria-hidden="true">
          Page {page + 1} sur {totalPages}
        </li>
        <li>{control(page + 1, "Page suivante", <ChevronRight size={18} aria-hidden="true" focusable="false" />, { disabled: page >= totalPages - 1 })}</li>
      </ul>
    </nav>
  );
}
