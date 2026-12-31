"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, cancelUnavailability, toApiError, type Unavailability } from "@/shared/api";
import { formatSlot, useHydrated } from "@/shared/lib";
import { Alert, ApiErrorPanel, Button } from "@/shared/ui";

type Props = {
  item: Unavailability;
  /** Réservé au gérant : annuler, et ouvrir les séances à replanifier. */
  manage: boolean;
  onCancelled?: () => void;
};

/** Une indisponibilité, les séances qu'elle touche et son annulation (cancelUnavailability – GER-012). */
export function UnavailabilityCard({ item, manage, onCancelled }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function cancel() {
    setPending(true);
    setError(null);
    try {
      await cancelUnavailability({ path: { unavailabilityId: item.id } });
      onCancelled?.();
      router.refresh();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    } finally {
      setPending(false);
    }
  }

  return (
    <Alert variant={item.impactedLessons.length > 0 ? "warning" : "info"} title={`Indisponible : ${item.reason}`}>
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      <p>{formatSlot(item)}</p>
      {item.impactedLessons.length > 0 ? (
        <>
          <p>Séances touchées, à replanifier :</p>
          <ul>
            {item.impactedLessons.map(lesson => (
              <li key={lesson.id}>
                {manage ? (
                  <a href={`/gerant/planning/${lesson.id}`}>
                    {lesson.student.displayName}, {formatSlot(lesson)}
                  </a>
                ) : (
                  `${lesson.student.displayName}, ${formatSlot(lesson)}`
                )}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>Aucune séance touchée.</p>
      )}
      {manage ? (
        <Button variant="tertiary" loading={pending} disabled={!hydrated} onClick={() => void cancel()} aria-label={`Annuler cette indisponibilité : ${item.reason}, ${formatSlot(item)}`}>
          Annuler cette indisponibilité
        </Button>
      ) : null}
    </Alert>
  );
}
