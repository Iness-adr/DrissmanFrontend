// Le contrat n'offre aucune lecture d'un signalement par l'élève : on garde l'identifiant reçu à la création
// pour permettre le dépôt du justificatif plus tard (voir docs/DECISIONS.md).
const KEY = (lessonId: string) => `drissman:absence:${lessonId}`;

export type StoredAbsence = { id: string; justificationDeadline?: string };

export function rememberAbsence(lessonId: string, value: StoredAbsence): void {
  try {
    localStorage.setItem(KEY(lessonId), JSON.stringify(value));
  } catch {
    // stockage refusé : le dépôt reste possible tant que la page est ouverte
  }
}

export function recallAbsence(lessonId: string): StoredAbsence | null {
  try {
    const raw = localStorage.getItem(KEY(lessonId));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null && "id" in parsed && typeof parsed.id === "string") {
      const deadline = "justificationDeadline" in parsed && typeof parsed.justificationDeadline === "string" ? parsed.justificationDeadline : undefined;
      return { id: parsed.id, ...(deadline ? { justificationDeadline: deadline } : {}) };
    }
  } catch {
    // valeur illisible : ignorée
  }
  return null;
}
