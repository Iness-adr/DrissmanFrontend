import type { QuotaBalance } from "@/shared/api";
import { formatDuration } from "@/shared/lib";
import styles from "./QuotaGauge.module.css";

export type QuotaGaugeProps = {
  /** « Code » ou « Conduite ». */
  label: string;
  balance: QuotaBalance;
};

/** Jauge de minutes. L'état est dit par le texte (« X restantes sur Y »), jamais par la couleur seule. */
export function QuotaGauge({ label, balance }: QuotaGaugeProps) {
  const total = balance.purchasedMinutes;
  const remaining = Math.max(0, balance.remainingMinutes);
  const used = Math.max(0, total - remaining);
  return (
    <div className={styles.gauge}>
      <p className={styles.head}>
        <strong>{label}</strong>
        <span>
          {formatDuration(remaining)} restantes sur {formatDuration(total)}
        </span>
      </p>
      <meter className={styles.meter} min={0} max={Math.max(total, 1)} value={Math.min(used, Math.max(total, 1))} aria-label={`${label} : ${formatDuration(used)} utilisées sur ${formatDuration(total)}`} />
      <p className={styles.detail}>
        Planifiées : {formatDuration(balance.plannedMinutes)} • Effectuées : {formatDuration(balance.completedMinutes)} • Annulées : {formatDuration(balance.cancelledMinutes)}
      </p>
    </div>
  );
}
