import type { ApiError } from "@/shared/api";
import { Alert, ApiErrorPanel } from "@/shared/ui";
import type { PlanningWarning } from "../model/usePlanningWarnings";

const TEXTS: Record<PlanningWarning, string> = {
  SUNDAY: "Cette séance tombe un dimanche.",
  OUTSIDE_STUDENT_HOURS: "Ce créneau est en dehors des plages habituelles de l’élève. Il en sera informé.",
  OUTSIDE_INSTRUCTOR_HOURS: "Ce créneau est en dehors des plages habituelles du moniteur.",
  INSTRUCTOR_REQUEST_PENDING: "Le moniteur a demandé une absence sur ce créneau. Cette demande attend votre décision."
};

/** Un avertissement n'empêche pas de planifier : il demande seulement une deuxième validation. */
export function PlanningWarnings({ warnings, error, onRetry }: { warnings: PlanningWarning[]; error: ApiError | null; onRetry: () => void }) {
  if (error) return <ApiErrorPanel error={error} onRetry={onRetry} />;
  if (warnings.length === 0) return null;
  return (
    <Alert variant="warning" title="Vérifiez avant de planifier">
      <ul>
        {warnings.map(warning => (
          <li key={warning}>{TEXTS[warning]}</li>
        ))}
      </ul>
      <p>Vous pouvez planifier malgré tout, ou changer le créneau.</p>
    </Alert>
  );
}
