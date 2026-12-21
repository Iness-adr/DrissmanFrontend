import { Stepper } from "@/shared/ui";

/** Étapes de la maquette. « Offre » et « Compte » sont faites quand on arrive au devis (offre choisie, connexion Kernel). */
export const TUNNEL_STEPS = ["Offre", "Compte", "Devis", "CGV", "Pièces", "Soumission"];

export function TunnelSteps({ current }: { current: "Devis" | "CGV" | "Pièces" | "Soumission" }) {
  return <Stepper horizontal label="Étapes de la souscription" steps={TUNNEL_STEPS.map(label => ({ label }))} current={TUNNEL_STEPS.indexOf(current)} />;
}
