"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createOrganization, idempotencyHeaders, useIntentMutation, type OrganizationCreate } from "@/shared/api";
import { useHydrated, type IdempotencyIntent } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, pageStyles as styles } from "@/shared/ui";
import { applicationErrors, applicationSchema, type ApplicationValues } from "../model/application";

const EMPTY: ApplicationValues = { legalName: "", tradeName: "", approvalNumber: "", line: "", city: "", phone: "", email: "" };

// createOrganization – AE-001
async function send(body: OrganizationCreate, intent: IdempotencyIntent) {
  return (await createOrganization({ body, headers: idempotencyHeaders(intent) })).data;
}

/** Étape « Informations » : la demande est créée au statut « En attente ». */
export function ApplyOrganization({ planCode }: { planCode: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof ApplicationValues, string | undefined>>>({});
  const { execute, pending, error } = useIntentMutation("drissman:organization-application", send);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next = applicationErrors(values);
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    const { line, city, tradeName, ...rest } = applicationSchema.parse(values);
    // maquette-only : absent du contrat officiel (planCode)
    const created = await execute({ ...rest, ...(tradeName ? { tradeName } : {}), address: { line, city }, planCode });
    if (created) router.push(`/inscription-auto-ecole/demande/${created.id}`);
  }

  const field = (key: keyof ApplicationValues, label: string, type = "text", required = true) => (
    <Field label={label} type={type} required={required} value={values[key]} error={errors[key] ?? error?.fieldErrors[key]} onChange={event => {
      setValues({ ...values, [key]: event.target.value });
      // Le message disparaît dès que le champ est corrigé ; il revient à l'envoi s'il reste un défaut.
      setErrors(current => ({ ...current, [key]: undefined }));
    }} />
  );

  return (
    <form onSubmit={submit} noValidate className={styles.list} aria-label="Informations de l’auto-école">
      {error ? <ApiErrorPanel error={error} /> : null}
      {field("legalName", "Raison sociale")}
      {field("tradeName", "Nom commercial", "text", false)}
      {field("approvalNumber", "Numéro d’agrément")}
      {field("line", "Adresse")}
      {field("city", "Ville")}
      {field("phone", "Téléphone", "tel")}
      {field("email", "E-mail", "email")}
      <Button type="submit" variant="primary" loading={pending} disabled={!hydrated}>
        Continuer
      </Button>
    </form>
  );
}
