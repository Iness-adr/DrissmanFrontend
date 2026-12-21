"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { createSite, idempotencyHeaders, useIntentMutation, type LicenceCode, type SiteCreate } from "@/shared/api";
import { useHydrated, type IdempotencyIntent } from "@/shared/lib";
import { ApiErrorPanel, Button, Checkbox, Field, pageStyles as styles } from "@/shared/ui";

const EMPTY = { name: "", line: "", city: "", phone: "" };

/** createSite – SGE-002. */
export function CreateSite({ organizationId }: { organizationId: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [values, setValues] = useState(EMPTY);
  const [categories, setCategories] = useState<LicenceCode[]>([]);
  const [missing, setMissing] = useState(false);
  const [done, setDone] = useState(false);
  const run = useCallback(async (body: SiteCreate, intent: IdempotencyIntent) => (await createSite({ path: { organizationId }, body, headers: idempotencyHeaders(intent) })).data, [organizationId]);
  const { execute, pending, error } = useIntentMutation(`drissman:site:${organizationId}`, run);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setDone(false);
    const clean = { name: values.name.trim(), line: values.line.trim(), city: values.city.trim(), phone: values.phone.trim() };
    const incomplete = Object.values(clean).some(value => !value) || categories.length === 0;
    setMissing(incomplete);
    if (incomplete) return;
    if (!(await execute({ name: clean.name, phone: clean.phone, address: { line: clean.line, city: clean.city }, licenceCategories: categories }))) return;
    setValues(EMPTY);
    setCategories([]);
    setDone(true);
    router.refresh();
  }

  const field = (key: keyof typeof EMPTY, label: string) => <Field label={label} required value={values[key]} onChange={event => setValues({ ...values, [key]: event.target.value })} />;

  return (
    <form onSubmit={submit} noValidate className={styles.list} aria-label="Ajouter un site">
      {error ? <ApiErrorPanel error={error} /> : null}
      {done ? <p role="status">Site ajouté.</p> : null}
      {field("name", "Nom du site")}
      {field("line", "Adresse")}
      {field("city", "Ville")}
      {field("phone", "Téléphone")}
      <fieldset className={styles.row}>
        <legend>Catégories proposées</legend>
        {(["A", "B", "C", "D"] as const).map(code => (
          <Checkbox key={code} label={code} checked={categories.includes(code)} onChange={event => setCategories(current => (event.target.checked ? [...current, code] : current.filter(item => item !== code)))} />
        ))}
      </fieldset>
      {missing ? <p role="alert">Remplissez tous les champs et cochez au moins une catégorie.</p> : null}
      <Button type="submit" variant="primary" loading={pending} disabled={!hydrated}>
        Ajouter le site
      </Button>
    </form>
  );
}
