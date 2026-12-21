"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { applySlot, parseSlot, ScheduleError, SlotFields, type Resources, type SlotErrors, type SlotValues } from "@/entities/planning";
import { idempotencyHeaders, ifMatchHeaders, rescheduleLesson, useIntentMutation, type LessonReschedule } from "@/shared/api";
import { useHydrated, type IdempotencyIntent } from "@/shared/lib";
import { Button, Field, pageStyles as styles } from "@/shared/ui";

export type RescheduleLessonProps = { lessonId: string; etag: string | null; resources: Resources; initial: SlotValues };

/** rescheduleLesson – GER-009 : `If-Match` et `Idempotency-Key`. */
export function RescheduleLesson({ lessonId, etag, resources, initial }: RescheduleLessonProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [slot, setSlot] = useState(initial);
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<SlotErrors & { reason?: string }>({});
  const [done, setDone] = useState(false);

  const run = useCallback(
    async (body: LessonReschedule, intent: IdempotencyIntent) => (await rescheduleLesson({ path: { lessonId }, body, headers: { ...idempotencyHeaders(intent), ...ifMatchHeaders(etag ?? "") } })).data,
    [lessonId, etag]
  );
  const { execute, pending, error, reset } = useIntentMutation(`reschedule-lesson:${lessonId}`, run);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setDone(false);
    const parsed = parseSlot(slot);
    const next = { ...parsed.errors, ...(reason.trim() ? {} : { reason: "Indiquez le motif." }) };
    setErrors(next);
    if (!parsed.slot || Object.keys(next).length > 0) return;
    if (await execute({ ...parsed.slot, reason: reason.trim() })) {
      setDone(true);
      router.refresh();
    }
  }

  return (
    <form onSubmit={submit} noValidate className={styles.list} aria-label="Replanifier la séance">
      {done ? <p role="status">Séance replanifiée.</p> : null}
      {error ? (
        <ScheduleError
          error={error}
          resources={resources}
          onPick={proposal => {
            setSlot(current => applySlot(current, proposal));
            reset();
          }}
          onRetry={() => {
            reset();
            router.refresh();
          }}
        />
      ) : null}
      <SlotFields values={slot} errors={errors} resources={resources} onChange={setSlot} />
      <Field label="Motif de la replanification" required value={reason} error={errors.reason} onChange={event => setReason(event.target.value)} />
      <Button type="submit" variant="primary" loading={pending} disabled={!hydrated}>
        Replanifier
      </Button>
    </form>
  );
}
