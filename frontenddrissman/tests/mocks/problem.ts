import { HttpResponse } from "msw";
import type { Problem } from "@/shared/api";

/** Réponse d'erreur au format du contrat (application/problem+json). */
export function problem(status: number, extra: Partial<Problem> = {}) {
  const body: Problem = { title: "Erreur simulée", status, code: "SIMULATED", ...extra };
  return HttpResponse.json(body, { status, headers: { "Content-Type": "application/problem+json" } });
}
