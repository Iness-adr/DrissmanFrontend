"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { useIntentMutation } from "@/shared/api";
import { useHydrated, type IdempotencyIntent } from "@/shared/lib";
import { ApiErrorPanel, Button } from "@/shared/ui";
import { executeLesson, type LessonAction } from "../api/execute";

const LABELS: Record<LessonAction, string> = { start: "Démarrer", complete: "Terminer", "no-show": "Déclarer l’élève absent" };

/** Une action sur une séance : « Démarrer », « Terminer » ou absence de l'élève. */
export function RunLesson({ lessonId, action, about, secondary = false }: { lessonId: string; action: LessonAction; about: string; secondary?: boolean }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const run = useCallback((id: string, intent: IdempotencyIntent) => executeLesson(action, id, intent), [action]);
  const { execute, pending, error } = useIntentMutation(`drissman:lesson:${action}:${lessonId}`, run);

  async function onClick() {
    if (await execute(lessonId)) router.refresh();
  }

  return (
    <div>
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      <Button variant={secondary || action === "no-show" ? "secondary" : "primary"} onClick={() => void onClick()} loading={pending} disabled={!hydrated} aria-label={`${LABELS[action]} : ${about}`}>
        {LABELS[action]}
      </Button>
    </div>
  );
}
