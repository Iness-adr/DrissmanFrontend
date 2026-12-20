import type { Enrollment } from "@/shared/api";
import { StatusBadge } from "@/shared/ui";
import styles from "./EnrollmentBadges.module.css";

/** Deux badges distincts : l'inscription et le dossier (CLAUDE.md §7, point 11). */
export function EnrollmentBadges({ enrollment }: { enrollment: Pick<Enrollment, "status" | "fileStatus"> }) {
  return (
    <span className={styles.badges}>
      <span className={styles.item}>
        <span className={styles.caption}>Inscription</span>
        <StatusBadge status={enrollment.status} />
      </span>
      <span className={styles.item}>
        <span className={styles.caption}>Dossier</span>
        <StatusBadge status={enrollment.fileStatus} />
      </span>
    </span>
  );
}
