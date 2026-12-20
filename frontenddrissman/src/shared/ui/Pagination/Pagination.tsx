import { ChevronLeft, ChevronRight } from "lucide-react";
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
  onPageChange: (page: number) => void;
  /** Si fourni, affiche le choix du nombre de lignes par page. */
  onSizeChange?: (size: number) => void;
  sizeOptions?: number[];
  className?: string;
};

const DEFAULT_SIZES = [10, 20, 50, 100];

/** Navigation entre pages. Ne fait aucun découpage : la page affichée vient du serveur (CLAUDE.md §4). */
export function Pagination({ page, size, totalItems, onPageChange, onSizeChange, sizeOptions = DEFAULT_SIZES, className }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / size));
  const first = totalItems === 0 ? 0 : page * size + 1;
  const last = Math.min((page + 1) * size, totalItems);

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
        <li>
          <button type="button" className={styles.button} onClick={() => onPageChange(page - 1)} disabled={page <= 0} aria-label="Page précédente">
            <ChevronLeft size={18} aria-hidden="true" focusable="false" />
          </button>
        </li>
        {getPageWindow(page, totalPages).map(item =>
          typeof item === "number" ? (
            <li key={item} className={styles.number}>
              <button
                type="button"
                className={cx(styles.button, item === page && styles.current)}
                aria-current={item === page ? "page" : undefined}
                aria-label={`Page ${item + 1}`}
                onClick={() => onPageChange(item)}
              >
                {item + 1}
              </button>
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
        <li>
          <button type="button" className={styles.button} onClick={() => onPageChange(page + 1)} disabled={page >= totalPages - 1} aria-label="Page suivante">
            <ChevronRight size={18} aria-hidden="true" focusable="false" />
          </button>
        </li>
      </ul>
    </nav>
  );
}
