import { Check } from "lucide-react";
import { cx } from "@/shared/lib";
import styles from "./Stepper.module.css";

export type Step = { label: string; description?: string };

export type StepperProps = {
  steps: Step[];
  /** Index (à partir de 0) de l'étape en cours ; les précédentes sont terminées. */
  current: number;
  /** Nom accessible de la liste (ex. « Étapes de l'inscription »). */
  label: string;
  /** Frise numérotée sur une ligne, même sur mobile (tunnel d'inscription). */
  horizontal?: boolean;
};

const STATE_LABELS = { done: "terminée", current: "en cours", todo: "à venir" } as const;

/** Parcours en étapes. L'état est dit en toutes lettres (texte masqué) : il ne repose ni sur la couleur ni sur l'icône. */
export function Stepper({ steps, current, label, horizontal = false }: StepperProps) {
  return (
    <ol className={cx(styles.stepper, horizontal && styles.horizontal)} aria-label={label}>
      {steps.map((step, index) => {
        const state = index < current ? "done" : index === current ? "current" : "todo";
        return (
          <li key={step.label} className={cx(styles.step, styles[state])} aria-current={state === "current" ? "step" : undefined}>
            <span className={styles.marker} aria-hidden="true">
              {state === "done" ? <Check size={16} focusable="false" /> : index + 1}
            </span>
            <span className={styles.text}>
              <span className={styles.label}>
                {step.label}
                <span className="sr-only"> ({STATE_LABELS[state]})</span>
              </span>
              {step.description ? <span className={styles.description}>{step.description}</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
