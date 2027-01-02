"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { applySlot, parseSlot, PlanningWarnings, ScheduleError, SlotFields, usePlanningWarnings, type Resources, type SlotErrors, type SlotValues } from "@/entities/planning";
import { idempotencyHeaders, planLesson, useIntentMutation, type LessonCreate } from "@/shared/api";
import { useHydrated, type IdempotencyIntent } from "@/shared/lib";
import { Button, Field, Select, pageStyles as styles } from "@/shared/ui";

export type PlanLessonProps = {
  siteId: string;
  students: { enrollmentId: string; name: string }[];
  resources: Resources;
  initial: SlotValues & { enrollmentId: string };
};

/** planLesson – GER-006 : seul le gérant planifie (décision 10). Les conflits viennent du serveur. */
export function PlanLesson({ siteId, students, resources, initial }: PlanLessonProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [enrollmentId, setEnrollmentId] = useState(initial.enrollmentId);
  const [meetingPoint, setMeetingPoint] = useState("");
  const [slot, setSlot] = useState<SlotValues>(initial);
  const [errors, setErrors] = useState<SlotErrors & { enrollmentId?: string }>({});

  const check = usePlanningWarnings(siteId);

  const run = useCallback(async (body: LessonCreate, intent: IdempotencyIntent) => (await planLesson({ path: { siteId }, body, headers: idempotencyHeaders(intent) })).data, [siteId]);
  const { execute, pending, error, reset } = useIntentMutation(`plan-lesson:${siteId}`, run);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = parseSlot(slot);
    const next = { ...parsed.errors, ...(enrollmentId ? {} : { enrollmentId: "Choisissez un élève." }) };
    setErrors(next);
    if (!parsed.slot || Object.keys(next).length > 0) return;
    if (!(await check.confirm({ enrollmentId, ...parsed.slot }))) return;
    const lesson = await execute({ enrollmentId, ...(meetingPoint.trim() ? { meetingPoint: meetingPoint.trim() } : {}), ...parsed.slot });
    if (lesson) router.push(`/gerant/planning/${lesson.id}`);
  }

  /** Un avertissement lu pour un créneau ne vaut pas pour un autre. */
  const changing = (update: () => void) => {
    check.clear();
    update();
  };

  return (
    <form onSubmit={submit} noValidate className={styles.list} aria-label="Planifier une séance">
      {error ? (
        <ScheduleError
          error={error}
          resources={resources}
          onPick={proposal => {
            setSlot(current => applySlot(current, proposal));
            check.clear();
            reset();
          }}
          onRetry={() => router.refresh()}
        />
      ) : null}
      <Select label="Élève" placeholder="Choisir…" value={enrollmentId} error={errors.enrollmentId} onChange={event => changing(() => setEnrollmentId(event.target.value))} options={students.map(item => ({ value: item.enrollmentId, label: item.name }))} />
      <SlotFields values={slot} errors={errors} resources={resources} onChange={next => changing(() => setSlot(next))} />
      <Field label="Point de rendez-vous" help="Facultatif." value={meetingPoint} onChange={event => setMeetingPoint(event.target.value)} />
      <PlanningWarnings warnings={check.warnings} error={check.error} onRetry={check.clear} />
      <Button type="submit" variant="primary" loading={pending || check.checking} disabled={!hydrated}>
        {check.warnings.length > 0 ? "Planifier malgré tout" : "Planifier la séance"}
      </Button>
    </form>
  );
}
