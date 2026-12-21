// startLesson – MON-003 ; completeLesson – MON-004 ; declareNoShow – MON-005. Phase APRES_MVP, affichée en mode maquette.
import { completeLesson, declareNoShow, idempotencyHeaders, startLesson } from "@/shared/api";
import type { IdempotencyIntent } from "@/shared/lib";

const CALLS = { start: startLesson, complete: completeLesson, "no-show": declareNoShow };
export type LessonAction = keyof typeof CALLS;

export async function executeLesson(action: LessonAction, lessonId: string, intent: IdempotencyIntent) {
  return (await CALLS[action]({ path: { lessonId }, body: { occurredAt: new Date().toISOString() }, headers: idempotencyHeaders(intent) })).data;
}
