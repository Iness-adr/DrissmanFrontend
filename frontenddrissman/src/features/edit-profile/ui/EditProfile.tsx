"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, toApiError, updateMyProfile, type Profile } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, pageStyles as styles } from "@/shared/ui";

/** updateMyProfile – ELV-001. L'e-mail et le mot de passe sont gérés par le service de connexion (décision 6). */
export function EditProfile({ profile }: { profile: Profile }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [values, setValues] = useState({ firstName: profile.firstName, lastName: profile.lastName, phone: profile.phone ?? "" });
  const [errors, setErrors] = useState<{ firstName?: string; lastName?: string }>({});
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);
  const bind = (key: keyof typeof values) => ({
    value: values[key],
    onChange: (event: { target: { value: string } }) => {
      setState("idle");
      setValues(current => ({ ...current, [key]: event.target.value }));
    }
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next = {
      ...(values.firstName.trim() ? {} : { firstName: "Indiquez votre prénom." }),
      ...(values.lastName.trim() ? {} : { lastName: "Indiquez votre nom." })
    };
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setState("pending");
    setError(null);
    try {
      await updateMyProfile({ body: { firstName: values.firstName.trim(), lastName: values.lastName.trim(), phone: values.phone.trim() } });
      setState("done");
      router.refresh();
    } catch (caught) {
      setState("idle");
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    }
  }

  return (
    <form onSubmit={submit} noValidate className={styles.list} aria-label="Mes informations">
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      {state === "done" ? <p role="status">Profil enregistré.</p> : null}
      <Field label="Prénom" autoComplete="given-name" required error={errors.firstName ?? error?.fieldErrors.firstName} {...bind("firstName")} />
      <Field label="Nom" autoComplete="family-name" required error={errors.lastName ?? error?.fieldErrors.lastName} {...bind("lastName")} />
      <Field label="Téléphone" type="tel" autoComplete="tel" error={error?.fieldErrors.phone} {...bind("phone")} />
      <Field label="E-mail" type="email" value={profile.email ?? ""} readOnly help="Géré par le service de connexion." />
      <Button type="submit" variant="primary" loading={state === "pending"} disabled={!hydrated}>
        Enregistrer
      </Button>
    </form>
  );
}
