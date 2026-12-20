/** Le devis n'est plus utilisable après sa date de fin de validité (instants ISO UTC). */
export function isQuoteExpired(validUntil: string, now: number = Date.now()): boolean {
  return Date.parse(validUntil) <= now;
}
