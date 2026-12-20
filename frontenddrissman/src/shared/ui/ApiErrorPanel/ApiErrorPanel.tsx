import Link from "next/link";
import { actionFor, type ApiError, type ErrorContext } from "@/shared/api";
import { Alert } from "../Alert";
import { Button } from "../Button";

export type ApiErrorPanelProps = {
  error: ApiError;
  context?: ErrorContext;
  /** Appelé par « Actualiser » ou « Réessayer ». Sans lui, ces actions ne sont pas proposées. */
  onRetry?: () => void;
};

/** Erreur d'API : message français du dictionnaire (jamais de texte technique) et action suggérée. */
export function ApiErrorPanel({ error, context, onRetry }: ApiErrorPanelProps) {
  const action = actionFor(error, context);
  return (
    <Alert variant="error">
      <p>{error.message}</p>
      {action && "href" in action ? <Link href={action.href}>{action.label}</Link> : null}
      {action && "callback" in action && onRetry ? (
        <Button variant="tertiary" onClick={onRetry}>
          {action.label}
        </Button>
      ) : null}
    </Alert>
  );
}
