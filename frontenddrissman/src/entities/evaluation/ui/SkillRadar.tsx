import type { Evaluation } from "@/shared/api";
import { SKILL_AXES as AXES } from "../model/axes";
import styles from "./SkillRadar.module.css";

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
