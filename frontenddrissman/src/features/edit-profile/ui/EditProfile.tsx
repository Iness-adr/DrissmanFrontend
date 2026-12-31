"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ApiError, toApiError, updateMyProfile, type Profile } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, pageStyles as styles } from "@/shared/ui";
import local from "./EditProfile.module.css";

/** updateMyProfile – ELV-001. L'e-mail et le mot de passe sont gérés par le service de connexion (décision 6).
 * Consultation d'abord ; « Modifier » ouvre la saisie, « Annuler » la ferme sans rien changer. */
export function EditProfile({ profile }: { profile: Profile }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [saved, setSaved] = useState({ firstName: profile.firstName, lastName: profile.lastName, phone: profile.phone ?? "" });
  const [values, setValues] = useState(saved);
  const [editing, setEditing] = useState(false);
  const firstField = useRef<HTMLInputElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  // Le focus suit le changement de mode, sauf au premier affichage.
  useEffect(() => {
    if (moved.current) (editing ? firstField : editButton).current?.focus();
  }, [editing]);
  const [errors, setErrors] = useState<{ firstName?: string; lastName?: string }>({});
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);

  function switchMode(next: boolean) {
    moved.current = true;
    setValues(saved);
    setErrors({});
    setError(null);
    setState("idle");
    setEditing(next);
  }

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
      const body = { firstName: values.firstName.trim(), lastName: values.lastName.trim(), phone: values.phone.trim() };
      await updateMyProfile({ body });
      moved.current = true;
      setSaved(body);
      setState("done");
      setEditing(false);
      router.refresh();
    } catch (caught) {
      setState("idle");
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    }
  }

  if (!editing)
    return (
      <div className={styles.list}>
        <div role="status">{state === "done" ? <p>Profil enregistré.</p> : null}</div>
        <dl className={local.values}>
          {[["Prénom", saved.firstName], ["Nom", saved.lastName], ["Téléphone", saved.phone], ["E-mail", profile.email]].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value || "Non renseigné"}</dd>
            </div>
          ))}
        </dl>
        <Button ref={editButton} variant="secondary" disabled={!hydrated} onClick={() => switchMode(true)}>
          Modifier
        </Button>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className={styles.list} aria-label="Mes informations">
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      <Field ref={firstField} label="Prénom" autoComplete="given-name" required error={errors.firstName ?? error?.fieldErrors.firstName} {...bind("firstName")} />
      <Field label="Nom" autoComplete="family-name" required error={errors.lastName ?? error?.fieldErrors.lastName} {...bind("lastName")} />
      <Field label="Téléphone" type="tel" autoComplete="tel" error={error?.fieldErrors.phone} {...bind("phone")} />
      <Field label="E-mail" type="email" value={profile.email ?? ""} readOnly help="Géré par le service de connexion." />
      <Button type="submit" variant="primary" loading={state === "pending"} disabled={!hydrated}>
        Enregistrer
      </Button>
      <Button variant="tertiary" disabled={state === "pending"} onClick={() => switchMode(false)}>
        Annuler
      </Button>
    </form>
  );
}
