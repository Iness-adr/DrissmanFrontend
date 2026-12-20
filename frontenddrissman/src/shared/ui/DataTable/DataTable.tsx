import { ChevronDown, ChevronsUpDown, ChevronUp } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/shared/lib";
import { EmptyState } from "../EmptyState";
import { ErrorState } from "../ErrorState";
import { Pagination, type PaginationProps } from "../Pagination";
import { Skeleton } from "../Skeleton";
import styles from "./DataTable.module.css";

export type SortDirection = "asc" | "desc";
export type SortState = { field: string; direction: SortDirection };

/** Convertit un tri en paramètre `sort` du contrat : « name » (croissant) ou « -name » (décroissant). */
export function sortToParam(sort: SortState | null | undefined): string | undefined {
  if (!sort) return undefined;
  return sort.direction === "desc" ? `-${sort.field}` : sort.field;
}

export type DataTableColumn<Row> = {
  key: string;
  header: string;
  render: (row: Row) => ReactNode;
  /** Colonne triable : un clic demande un tri au serveur (jamais de tri local). */
  sortable?: boolean;
  /** Champ envoyé dans `sort` (par défaut `key`). */
  sortField?: string;
  align?: "start" | "end";
};

export type DataTableProps<Row> = {
  /** Nom accessible du tableau ; affiché aux lecteurs d'écran. */
  caption: string;
  columns: DataTableColumn<Row>[];
  /** Lignes de LA page courante, déjà triées et paginées par le serveur. */
  rows: Row[];
  getRowId: (row: Row) => string;
  sort?: SortState | null;
  onSortChange?: (sort: SortState | null) => void;
  loading?: boolean;
  /** Si défini, remplace le contenu par un état d'erreur. */
  error?: boolean;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  pagination?: PaginationProps;
};

const SKELETON_ROWS = 5;

/**
 * Tableau de données piloté par le serveur : le tri et la pagination sont des demandes (callbacks),
 * le tableau n'ordonne, ne filtre et ne découpe jamais les lignes lui-même (CLAUDE.md §4).
 */
export function DataTable<Row>({
  caption,
  columns,
  rows,
  getRowId,
  sort,
  onSortChange,
  loading = false,
  error = false,
  onRetry,
  emptyTitle = "Aucun résultat",
  emptyDescription,
  emptyAction,
  pagination
}: DataTableProps<Row>) {
  if (error) return <ErrorState onRetry={onRetry} />;

  function nextSort(column: DataTableColumn<Row>): SortState | null {
    const field = column.sortField ?? column.key;
    if (!sort || sort.field !== field) return { field, direction: "asc" };
    return sort.direction === "asc" ? { field, direction: "desc" } : null;
  }

  const isEmpty = !loading && rows.length === 0;

  return (
    <div className={styles.container}>
      <div className={styles.scroll} role="region" aria-label={caption} tabIndex={0} aria-busy={loading || undefined}>
        <table className={styles.table}>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map(column => {
                const field = column.sortField ?? column.key;
                const active = sort?.field === field ? sort : null;
                const ariaSort = column.sortable ? (active ? (active.direction === "asc" ? "ascending" : "descending") : "none") : undefined;
                return (
                  <th key={column.key} scope="col" aria-sort={ariaSort} className={cx(styles.th, column.align === "end" && styles.end)}>
                    {column.sortable && onSortChange ? (
                      <button type="button" className={styles.sortButton} onClick={() => onSortChange(nextSort(column))}>
                        {column.header}
                        {active ? (
                          active.direction === "asc" ? (
                            <ChevronUp size={16} aria-hidden="true" focusable="false" />
                          ) : (
                            <ChevronDown size={16} aria-hidden="true" focusable="false" />
                          )
                        ) : (
                          <ChevronsUpDown size={16} aria-hidden="true" focusable="false" className={styles.sortIdle} />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
                  <tr key={`skeleton-${index}`} className={styles.row}>
                    {columns.map(column => (
                      <td key={column.key} className={styles.td}>
                        <Skeleton width="80%" />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map(row => (
                  <tr key={getRowId(row)} className={styles.row}>
                    {columns.map(column => (
                      <td key={column.key} className={cx(styles.td, column.align === "end" && styles.end)}>
                        {column.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
        {loading ? <p className="sr-only">Chargement des données…</p> : null}
      </div>
      {isEmpty ? <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} /> : null}
      {pagination ? <Pagination {...pagination} /> : null}
    </div>
  );
}
