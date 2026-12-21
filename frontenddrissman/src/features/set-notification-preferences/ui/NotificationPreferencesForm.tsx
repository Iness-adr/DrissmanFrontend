"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, toApiError, updateMyNotificationPreferences, type NotificationPreferences } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Checkbox, pageStyles as styles } from "@/shared/ui";

const CHANNELS = [
  { key: "email", label: "E-mail" },
  { key: "sms", label: "SMS" },
  { key: "push", label: "Notifications push" }
] as const;

/** updateMyNotificationPreferences – NOT-002. */
export function NotificationPreferencesForm({ initial }: { initial: NotificationPreferences }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [values, setValues] = useState(initial);
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setState("pending");
    setError(null);
    try {
      await updateMyNotificationPreferences({ body: values });
      setState("done");
      router.refresh();
    } catch (caught) {
      setState("idle");
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    }
  }

  return (
    <form onSubmit={submit} className={styles.list} aria-label="Préférences de notification">
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      {state === "done" ? <p role="status">Préférences enregistrées.</p> : null}
      {CHANNELS.map(channel => (
        <Checkbox
          key={channel.key}
          label={channel.label}
          checked={values[channel.key]}
          onChange={event => {
            setState("idle");
            setValues(current => ({ ...current, [channel.key]: event.target.checked }));
          }}
        />
      ))}
      <Button type="submit" variant="secondary" loading={state === "pending"} disabled={!hydrated}>
        Enregistrer les préférences
      </Button>
    </form>
  );
}
