// Barèmes du contrat (EvaluationInput).
export const SCORES = [
  { key: "vehicleKnowledge", label: "Véhicule", max: 5 },
  { key: "traffic", label: "Circulation", max: 8 },
  { key: "parking", label: "Créneau", max: 7 }
] as const;

export type Scores = Record<(typeof SCORES)[number]["key"], number>;

/** `null` si une note manque ou sort du barème. */
export function parseScores(values: Record<string, string>): Scores | null {
  const result = {} as Scores;
  for (const { key, max } of SCORES) {
    const text = (values[key] ?? "").trim().replace(",", ".");
    const value = Number(text);
    if (text === "" || !Number.isFinite(value) || value < 0 || value > max) return null;
    result[key] = value;
  }
  return result;
}
