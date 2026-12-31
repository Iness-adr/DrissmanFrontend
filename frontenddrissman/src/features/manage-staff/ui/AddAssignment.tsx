"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { ApiError, createAssignment, toApiError, type LicenceCode } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Checkbox, Field, Select, pageStyles as styles } from "@/shared/ui";

type StaffRole = "MONITEUR" | "SECRETAIRE" | "GERANT";
const STAFF_LABELS: Record<StaffRole, string> = { MONITEUR: "Moniteur", SECRETAIRE: "Secrétaire", GERANT: "Gérant" };
const ROLES = Object.keys(STAFF_LABELS) as StaffRole[];
const OTHER = "";

type Props = {
  sites: { id: string; name: string }[];
  /** Personnes déjà connues de l'auto-école et sans affectation active. */
  people: { id: string; name: string }[];
};

/** createAssignment – réservé au super-gérant (décision 1). */
export function AddAssignment({ sites, people }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [siteId, setSiteId] = useState(sites[0]?.id ?? "");
  const [known, setKnown] = useState(OTHER);
  const [typed, setTyped] = useState("");
  const userId = known || typed.trim();
  const [role, setRole] = useState<StaffRole>("GERANT");
  const [categories, setCategories] = useState<LicenceCode[]>([]);
  const [errors, setErrors] = useState<{ userId?: string; categories?: string }>({});
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next = {
      ...(z.guid().safeParse(userId).success ? {} : { userId: "Identifiant attendu au format UUID." }),
      ...(role === "MONITEUR" && categories.length === 0 ? { categories: "Cochez au moins une catégorie pour un moniteur." } : {})
    };
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setState("pending");
    setError(null);
    try {
      await createAssignment({ path: { siteId }, body: { userId, role, ...(role === "MONITEUR" ? { licenceCategories: categories } : {}) } });
      setState("done");
      setKnown(OTHER);
      setTyped("");
      setCategories([]);
      router.refresh();
    } catch (caught) {
      setState("idle");
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    }
  }

  return (
    <form onSubmit={submit} noValidate className={styles.list} aria-label="Affecter une personne">
      {error ? <ApiErrorPanel error={error} onRetry={() => router.refresh()} /> : null}
      {state === "done" ? <p role="status">Affectation enregistrée.</p> : null}
      {people.length > 0 ? <Select label="Personne" value={known} onChange={event => setKnown(event.target.value)} options={[{ value: OTHER, label: "Autre compte" }, ...people.map(person => ({ value: person.id, label: person.name }))]} /> : null}
      {known === OTHER ? <Field label="Identifiant du compte" help="UUID du compte Kernel de la personne." required value={typed} error={errors.userId} onChange={event => setTyped(event.target.value)} /> : null}
      <Select label="Site" value={siteId} onChange={event => setSiteId(event.target.value)} options={sites.map(site => ({ value: site.id, label: site.name }))} />
      <Select
        label="Rôle"
        value={role}
        onChange={event => setRole(event.target.value as StaffRole)}
        options={ROLES.map(value => ({ value, label: STAFF_LABELS[value] }))}
      />
      {role === "MONITEUR" ? (
        <fieldset className={styles.row}>
          <legend>Catégories enseignées</legend>
          {(["A", "B", "C", "D"] as const).map(code => (
            <Checkbox key={code} label={code} checked={categories.includes(code)} onChange={event => setCategories(current => (event.target.checked ? [...current, code] : current.filter(item => item !== code)))} />
          ))}
          {errors.categories ? <p role="alert">{errors.categories}</p> : null}
        </fieldset>
      ) : null}
      <Button type="submit" variant="primary" loading={state === "pending"} disabled={!hydrated}>
        Affecter
      </Button>
    </form>
  );
}
