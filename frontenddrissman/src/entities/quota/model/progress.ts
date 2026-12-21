import type { QuotaBalance } from "@/shared/api";

/** Part des minutes achetées déjà effectuées, en pourcentage. */
export function completionPercent(...balances: QuotaBalance[]): number {
  const purchased = balances.reduce((total, balance) => total + balance.purchasedMinutes, 0);
  const completed = balances.reduce((total, balance) => total + balance.completedMinutes, 0);
  return purchased > 0 ? Math.min(100, Math.round((completed / purchased) * 100)) : 0;
}
