import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cx, pageNumbers } from "@/shared/lib";
import styles from "./NumberedPagination.module.css";

export type NumberedPaginationProps = {
  /** Page courante, comptée à partir de 0 comme au contrat. */
  page: number;
  size: number;
  totalItems: number;
  hrefFor: (page: number) => string;
};

/** « ‹ 1 2 3 … 5 › » (maquettes 05 et 08). */
export function NumberedPagination({ page, size, totalItems, hrefFor }: NumberedPaginationProps) {
  const pages = Math.ceil(totalItems / size);
  if (pages <= 1) return null;
  const current = page + 1;
  const arrow = (target: number, label: string, icon: ReactNode) =>
    target >= 1 && target <= pages ? (
      <Link href={hrefFor(target - 1)} className={cx(styles.page, styles.arrow)} aria-label={label}>
        {icon}
      </Link>
    ) : (
      <span className={cx(styles.page, styles.arrow, styles.off)} aria-hidden="true">
        {icon}
      </span>
    );
  return (
    <nav aria-label="Pagination" className={styles.pages}>
      {arrow(current - 1, "Page précédente", <ChevronLeft size={16} aria-hidden="true" />)}
      {pageNumbers(current, pages).map((number, index) =>
        number === null ? (
          <span key={`gap-${index}`}>…</span>
        ) : (
          <Link key={number} href={hrefFor(number - 1)} className={styles.page} aria-label={`Page ${number}`} aria-current={number === current ? "page" : undefined}>
            {number}
          </Link>
        )
      )}
      {arrow(current + 1, "Page suivante", <ChevronRight size={16} aria-hidden="true" />)}
    </nav>
  );
}
