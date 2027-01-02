"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { applySlot, parseSlot, PlanningWarnings, ScheduleError, SlotFields, usePlanningWarnings, type Resources, type SlotErrors, type SlotValues } from "@/entities/planning";
import { idempotencyHeaders, ifMatchHeaders, rescheduleLesson, useIntentMutation, type LessonReschedule } from "@/shared/api";
import { useHydrated, type IdempotencyIntent } from "@/shared/lib";
import { Button, Field, pageStyles as styles } from "@/shared/ui";

export type RescheduleLessonProps = { lessonId: string; siteId: string; enrollmentId: string; etag: string | null; resources: Resources; initial: SlotValues };

/**
 * rescheduleLesson – GER-009 : `If-Match` et `Idempotency-Key`. Le formulaire repart des valeurs du serveur à chaque
 * nouvelle version de la séance ; la confirmation, tenue ici, reste affichée.
 */
export function RescheduleLesson(props: RescheduleLessonProps) {
  const [done, setDone] = useState(false);
  return (
    <>
      <div role="status">{done ? <p>Séance replanifiée.</p> : null}</div>
      <RescheduleForm key={props.etag} {...props} onDone={setDone} />
    </>
  );
}

function RescheduleForm({ lessonId, siteId, enrollmentId, etag, resources, initial, onDone }: RescheduleLessonProps & { onDone: (done: boolean) => void }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [slot, setSlot] = useState(initial);
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<SlotErrors & { reason?: string }>({});

  const check = usePlanningWarnings(siteId);

  const run = useCallback(
    async (body: LessonReschedule, intent: IdempotencyIntent) => (await rescheduleLesson({ path: { lessonId }, body, headers: { ...idempotencyHeaders(intent), ...ifMatchHeaders(etag ?? "") } })).data,
    [lessonId, etag]
  );
  const { execute, pending, error, reset } = useIntentMutation(`reschedule-lesson:${lessonId}`, run);

  async function submit(event: FormEvent) {
    event.preventDefault();
    onDone(false);
    const parsed = parseSlot(slot);
    const next = { ...parsed.errors, ...(reason.trim() ? {} : { reason: "Indiquez le motif." }) };
    setErrors(next);
    if (!parsed.slot || Object.keys(next).length > 0) return;
    if (!(await check.confirm({ enrollmentId, ...parsed.slot }))) return;
    if (await execute({ ...parsed.slot, reason: reason.trim() })) {
      onDone(true);
      router.refresh();
    }
  }

  return (
    <form onSubmit={submit} noValidate className={styles.list} aria-label="Replanifier la séance">
      {error ? (
        <ScheduleError
          error={error}
          resources={resources}
          onPick={proposal => {
            setSlot(current => applySlot(current, proposal));
            check.clear();
            reset();
          }}
          onRetry={() => {
            reset();
            router.refresh();
          }}
        />
      ) : null}
      <SlotFields
        values={slot}
        errors={errors}
        resources={resources}
        onChange={next => {
          check.clear();
          setSlot(next);
        }}
      />
      <Field label="Motif de la replanification" required value={reason} error={errors.reason} onChange={event => setReason(event.target.value)} />
      <PlanningWarnings warnings={check.warnings} error={check.error} onRetry={check.clear} />
      <Button type="submit" variant="primary" loading={pending || check.checking} disabled={!hydrated}>
        {check.warnings.length > 0 ? "Replanifier malgré tout" : "Replanifier"}
      </Button>
    </form>
  );
}
