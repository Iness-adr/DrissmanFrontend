"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { SKILL_AXES } from "@/entities/evaluation";
import { useIntentMutation, type EvaluationInput } from "@/shared/api";
import { useHydrated, type IdempotencyIntent } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, TextArea } from "@/shared/ui";
import { evaluate } from "../api/evaluate";
import { parseScores } from "../model/scores";

/** « Saisie des notes » d'une séance. */
export function EvaluateLesson({ lessonId }: { lessonId: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [values, setValues] = useState<Record<string, string>>({});
  const [observations, setObservations] = useState("");
  const [invalid, setInvalid] = useState(false);
  const run = useCallback((input: EvaluationInput, intent: IdempotencyIntent) => evaluate(lessonId, input, intent), [lessonId]);
  const { execute, pending, error } = useIntentMutation(`drissman:evaluation:${lessonId}`, run);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const scores = parseScores(values);
    setInvalid(!scores);
    if (!scores) return;
    const note = observations.trim();
    if (await execute({ ...scores, ...(note ? { observations: note } : {}) })) router.refresh();
  }

  return (
    <form onSubmit={event => void onSubmit(event)} noValidate aria-label="Saisie des notes">
      {error ? <ApiErrorPanel error={error} /> : null}
      {SKILL_AXES.map(score => (
        <Field key={score.key} label={`${score.label} (sur ${score.max})`} inputMode="decimal" value={values[score.key] ?? ""} onChange={event => setValues({ ...values, [score.key]: event.target.value })} required />
      ))}
      <TextArea label="Observations" value={observations} onChange={event => setObservations(event.target.value)} />
      {invalid ? <p role="alert">Saisissez les trois notes, dans la limite de chaque barème.</p> : null}
      <Button type="submit" variant="primary" loading={pending} disabled={!hydrated}>
        Valider l’évaluation
      </Button>
    </form>
  );
}
