/** Trois offres au plus (choix d'interface : lisibilité sur petit écran). */
export const MAX_COMPARED = 3;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Identifiants valides, sans doublon, au plus MAX_COMPARED. */
export function cleanOfferIds(values: string | string[] | undefined): string[] {
  const list = values === undefined ? [] : Array.isArray(values) ? values : values.split(",");
  return [...new Set(list.filter(value => UUID.test(value)))].slice(0, MAX_COMPARED);
}

export function comparisonHref(ids: string[]): string {
  return ids.length === 0 ? "/comparateur" : `/comparateur?${new URLSearchParams(ids.map(id => ["offre", id]))}`;
}
