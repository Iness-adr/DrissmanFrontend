import type { Evaluation } from "@/shared/api";
import styles from "./SkillRadar.module.css";

// Barèmes du contrat : connaissance du véhicule /5, circulation /8, stationnement /7.
const AXES = [
  { key: "vehicleKnowledge", label: "Véhicule", max: 5 },
  { key: "traffic", label: "Circulation", max: 8 },
  { key: "parking", label: "Créneau", max: 7 }
] as const;

const point = (index: number, ratio: number) => {
  const angle = (Math.PI * 2 * index) / AXES.length - Math.PI / 2;
  return `${50 + Math.cos(angle) * 40 * ratio},${50 + Math.sin(angle) * 40 * ratio}`;
};
const polygon = (ratio: (index: number) => number) => AXES.map((_, index) => point(index, ratio(index))).join(" ");

/** Radar des compétences de la dernière évaluation ; les notes sont aussi écrites en liste. */
export function SkillRadar({ evaluation }: { evaluation: Evaluation }) {
  return (
    <div className={styles.radar}>
      <svg viewBox="0 0 100 90" aria-hidden="true" focusable="false">
        {[0.33, 0.66, 1].map(step => (
          <polygon key={step} className={styles.grid} points={polygon(() => step)} />
        ))}
        <polygon className={styles.shape} points={polygon(index => Math.min(1, evaluation[AXES[index]!.key] / AXES[index]!.max))} />
      </svg>
      <ul>
        {AXES.map(axis => (
          <li key={axis.key}>
            <span>{axis.label}</span>
            <strong>
              {evaluation[axis.key].toLocaleString("fr-FR")} / {axis.max}
            </strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
