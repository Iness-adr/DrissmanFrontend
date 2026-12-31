const MARK = "x-maquette-added";
/**
 * Écarts arbitrés, posés sur l'objet concerné : clé modifiée ou supprimée → « C-xx : raison ».
 * « properties/x » vise un seul élément d'un objet qui ne peut pas porter la marque (elle y deviendrait un champ).
 */
const CHANGED = "x-maquette-changed";
const REASON = /^C-\d{2} : \S/;
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const marked = (value: unknown) => isObject(value) && value[MARK] === true;
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Éléments de liste comparés par identité : paramètre (nom et emplacement ou référence), sinon valeur entière. */
const identity = (item: unknown) => (isObject(item) && (item.name || item.$ref) ? JSON.stringify([item.name, item.in, item.$ref]) : JSON.stringify(item));

export function findDifferences(official: unknown, working: unknown, path = "", inMarked = false, fromParent: Record<string, unknown> = {}): string[] {
  if (isObject(official) && isObject(working)) {
    const covered = inMarked || marked(working);
    const all = { ...fromParent, ...(isObject(working[CHANGED]) ? working[CHANGED] : {}) };
    const changed = Object.fromEntries(Object.entries(all).filter(([key]) => !key.includes("/")));
    const below = (parent: string) => Object.fromEntries(Object.entries(all).filter(([key]) => key.startsWith(`${parent}/`)).map(([key, reason]) => [key.slice(parent.length + 1), reason]));
    const found = Object.keys(official)
      .filter(key => !(key in changed))
      .flatMap(key => (key in working ? findDifferences(official[key], working[key], `${path}/${key}`, covered, below(key)) : [`supprimé : ${path}/${key}`]));
    // Un écart déclaré doit être justifié et réel : une marque oubliée masquerait une modification future.
    const declared = Object.entries(changed).flatMap(([key, reason]) => [
      ...(typeof reason === "string" && REASON.test(reason) ? [] : [`écart sans justification : ${path}/${key}`]),
      ...(key in official && !equal(official[key], working[key]) ? [] : [`écart déclaré sans effet : ${path}/${key}`])
    ]);
    // Une marque qui vise un objet absent ne serait jamais contrôlée.
    const lost = Object.keys(all).filter(key => key.includes("/") && !(isObject(official[key.split("/")[0]!]) && isObject(working[key.split("/")[0]!]))).map(key => `écart déclaré sans effet : ${path}/${key}`);
    const added = Object.keys(working)
      .filter(key => key !== MARK && key !== CHANGED && !(key in official) && !covered && !marked(working[key]))
      .map(key => `ajout non marqué : ${path}/${key}`);
    return [...found, ...declared, ...lost, ...added];
  }
  if (Array.isArray(official) && Array.isArray(working)) {
    const byId = new Map(working.map(item => [identity(item), item]));
    const known = new Set(official.map(identity));
    const found = official.flatMap(item => (byId.has(identity(item)) ? findDifferences(item, byId.get(identity(item)), `${path}/${identity(item)}`, inMarked) : [`supprimé : ${path}/${identity(item)}`]));
    const added = working.filter(item => !known.has(identity(item)) && !inMarked && !marked(item)).map(item => `ajout non marqué : ${path}/${identity(item)}`);
    return [...found, ...added];
  }
  return equal(official, working) ? [] : [`modifié : ${path}`];
}
