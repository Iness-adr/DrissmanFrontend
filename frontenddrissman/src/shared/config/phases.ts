/** Phases du contrat (`x-phase`). Un écran d'une phase inactive est absent du menu et répond 404. */
export type Phase = "MVP" | "APRES_MVP" | "SEMESTRE_2";

export const PHASE_FLAGS: Readonly<Record<Phase, boolean>> = {
  MVP: true,
  APRES_MVP: false,
  SEMESTRE_2: false
};

export function isPhaseEnabled(phase: Phase): boolean {
  return PHASE_FLAGS[phase];
}
