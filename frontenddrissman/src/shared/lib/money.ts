/** Montants : entiers en XAF, jamais de décimale (CLAUDE.md §4). Affichage « 280 000 FCFA ». */
const NBSP = "\u00a0";

export function formatMoney(amount: number): string {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError("Montant XAF invalide : entier positif ou nul attendu.");
  }
  const grouped = String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${grouped}${NBSP}FCFA`;
}
