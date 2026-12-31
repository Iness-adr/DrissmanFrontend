/** Réglages de l'écran, écrits dans l'adresse. Les pages commencent à 0. */
export type FinancesParams = { page: number; soldes: number; echeances: number; overdueOnly: boolean; everyone: boolean };

const page = (value: string | undefined) => Math.max(0, Number.parseInt(value ?? "0", 10) || 0);

export function parseFinances(raw: Record<string, string | undefined>): FinancesParams {
  return { page: page(raw.page), soldes: page(raw.soldes), echeances: page(raw.echeances), overdueOnly: raw.retard === "1", everyone: raw.tous === "1" };
}

/** Change un réglage en gardant les autres ; `anchor` ramène au bon tableau. */
export function financesHref(current: FinancesParams, change: Partial<FinancesParams>, anchor?: "paiements" | "soldes" | "echeances"): string {
  const next = { ...current, ...change };
  const query = new URLSearchParams();
  for (const key of ["page", "soldes", "echeances"] as const) if (next[key] > 0) query.set(key, String(next[key]));
  if (next.overdueOnly) query.set("retard", "1");
  if (next.everyone) query.set("tous", "1");
  return `/gerant/finances${query.size > 0 ? `?${query}` : ""}${anchor ? `#${anchor}` : ""}`;
}
