"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import { ApiError, createContactMessage, toApiError } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, pageStyles as styles, TextArea } from "@/shared/ui";

const schema = z.object({
  name: z.string().trim().min(1, "Indiquez votre nom.").max(120, "Nom trop long."),
  email: z.email("Indiquez une adresse e-mail valide."),
  message: z.string().trim().min(10, "Écrivez au moins 10 caractères.").max(2000, "Message trop long.")
});

type Values = z.input<typeof schema>;
const EMPTY: Values = { name: "", email: "", message: "" };

export function ContactForm() {
  const hydrated = useHydrated();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string | undefined>>>({});
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = schema.safeParse(values);
    setErrors(parsed.success ? {} : Object.fromEntries(parsed.error.issues.map(issue => [issue.path[0], issue.message])));
    if (!parsed.success) return;
    setState("pending");
    setError(null);
    try {
      // maquette-only : absent du contrat officiel
      await createContactMessage({ body: parsed.data });
      setState("done");
      setValues(EMPTY);
    } catch (caught) {
      setState("idle");
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    }
  }

  const bind = (key: keyof Values) => ({
    value: values[key],
    error: errors[key] ?? error?.fieldErrors[key],
    onChange: (event: { target: { value: string } }) => {
      setValues({ ...values, [key]: event.target.value });
      setErrors(current => ({ ...current, [key]: undefined }));
    }
  });

  return (
    <form onSubmit={submit} noValidate className={styles.list} aria-label="Nous écrire">
      {error ? <ApiErrorPanel error={error} /> : null}
      {state === "done" ? <p role="status">Message envoyé. Merci.</p> : null}
      <Field label="Nom complet" autoComplete="name" required {...bind("name")} />
      <Field label="E-mail" type="email" autoComplete="email" required {...bind("email")} />
      <TextArea label="Message" rows={5} required {...bind("message")} />
      <Button type="submit" variant="primary" loading={state === "pending"} disabled={!hydrated}>
        Envoyer le message
      </Button>
    </form>
  );
}
