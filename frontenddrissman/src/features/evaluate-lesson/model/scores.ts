import { SKILL_AXES } from "@/entities/evaluation";

export type Scores = Record<(typeof SKILL_AXES)[number]["key"], number>;

/** `null` si une note manque ou sort du barème. */
export function parseScores(values: Record<string, string>): Scores | null {
  const result = {} as Scores;
  for (const { key, max } of SKILL_AXES) {
    const text = (values[key] ?? "").trim().replace(",", ".");
    const value = Number(text);
    if (text === "" || !Number.isFinite(value) || value < 0 || value > max) return null;
    result[key] = value;
  }
  return result;
}
