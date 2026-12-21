import styles from "./ProgressRing.module.css";

/** Anneau de progression : la valeur est écrite au centre, jamais dite par la couleur seule. */
export function ProgressRing({ value, label }: { value: number; label: string }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={styles.ring} role="img" aria-label={`${label} : ${percent} %`}>
      <svg viewBox="0 0 36 36" aria-hidden="true" focusable="false">
        <circle className={styles.track} cx="18" cy="18" r="15.915" />
        <circle className={styles.value} cx="18" cy="18" r="15.915" strokeDasharray={`${percent} ${100 - percent}`} strokeDashoffset="25" />
      </svg>
      <span>{percent} %</span>
    </div>
  );
}
