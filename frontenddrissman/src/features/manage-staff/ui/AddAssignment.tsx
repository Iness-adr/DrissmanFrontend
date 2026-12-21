"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { ApiError, createAssignment, toApiError, type LicenceCode } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Checkbox, Field, Select, pageStyles as styles } from "@/shared/ui";

type StaffRole = "MONITEUR" | "SECRETAIRE" | "GERANT";
const STAFF_LABELS: Record<StaffRole, string> = { MONITEUR: "Moniteur", SECRETAIRE: "Secrétaire", GERANT: "Gérant" };
const SITE_ROLES: StaffRole[] = ["MONITEUR", "SECRETAIRE"];

/** createAssignment – ORG-003. La nomination d'un gérant est réservée au super-gérant : proposée seulement sur demande. */
export function AddAssignment({ siteId, roles = SITE_ROLES }: { siteId: string; roles?: StaffRole[] }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState<StaffRole>(roles[0] ?? "MONITEUR");
  const [categories, setCategories] = useState<LicenceCode[]>([]);
  const [errors, setErrors] = useState<{ userId?: string; categories?: string }>({});
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next = {
      ...(z.guid().safeParse(userId.trim()).success ? {} : { userId: "Identifiant attendu au format UUID." }),
      ...(role === "MONITEUR" && categories.length === 0 ? { categories: "Cochez au moins une catégorie pour un moniteur." } : {})
    };
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setState("pending");
    setError(null);
    try {
      await createAssignment({ path: { siteId }, body: { userId: userId.trim(), role, ...(role === "MONITEUR" ? { licenceCategories: categories } : {}) } });
      setState("done");
      setUserId("");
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
      <Field label="Identifiant du compte" help="UUID du compte Kernel de la personne." required value={userId} error={errors.userId} onChange={event => setUserId(event.target.value)} />
      <Select
        label="Rôle"
        value={role}
        onChange={event => setRole(event.target.value as StaffRole)}
        options={roles.map(value => ({ value, label: STAFF_LABELS[value] }))}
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
