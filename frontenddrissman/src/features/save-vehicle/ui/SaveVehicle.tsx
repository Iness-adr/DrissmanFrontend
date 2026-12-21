"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, createVehicle, ifMatchHeaders, toApiError, updateVehicle, type LicenceCode, type Vehicle } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Checkbox, Field, pageStyles as styles } from "@/shared/ui";

type Props = { siteId: string; vehicle?: Vehicle; etag?: string | null };

/** createVehicle, updateVehicle (`If-Match`) – GER-011. */
export function SaveVehicle({ siteId, vehicle, etag }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [registration, setRegistration] = useState(vehicle?.registration ?? "");
  const [brand, setBrand] = useState(vehicle?.brand ?? "");
  const [model, setModel] = useState(vehicle?.model ?? "");
  const [categories, setCategories] = useState<LicenceCode[]>(vehicle?.licenceCategories ?? []);
  const [errors, setErrors] = useState<{ registration?: string; categories?: string }>({});
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const next = {
      ...(registration.trim() ? {} : { registration: "Indiquez l’immatriculation." }),
      ...(categories.length > 0 ? {} : { categories: "Cochez au moins une catégorie." })
    };
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    const body = { registration: registration.trim(), licenceCategories: categories, ...(brand.trim() ? { brand: brand.trim() } : {}), ...(model.trim() ? { model: model.trim() } : {}) };
    setState("pending");
    setError(null);
    try {
      if (vehicle) await updateVehicle({ path: { vehicleId: vehicle.id }, body, headers: ifMatchHeaders(etag ?? "") });
      else await createVehicle({ path: { siteId }, body });
      setState("done");
      if (!vehicle) {
        setRegistration("");
        setBrand("");
        setModel("");
        setCategories([]);
      }
      router.refresh();
    } catch (caught) {
      setState("idle");
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    }
  }

  return (
    <form onSubmit={submit} noValidate className={styles.list} aria-label={vehicle ? "Modifier le véhicule" : "Ajouter un véhicule"}>
      {error ? (
        <ApiErrorPanel
          error={error}
          onRetry={() => {
            setError(null);
            router.refresh();
          }}
        />
      ) : null}
      {state === "done" ? <p role="status">Véhicule enregistré.</p> : null}
      <Field label="Immatriculation" required value={registration} error={errors.registration} onChange={event => setRegistration(event.target.value)} />
      <Field label="Marque" value={brand} onChange={event => setBrand(event.target.value)} />
      <Field label="Modèle" value={model} onChange={event => setModel(event.target.value)} />
      <fieldset className={styles.row}>
        <legend>Catégories de permis</legend>
        {(["A", "B", "C", "D"] as const).map(code => (
          <Checkbox key={code} label={code} checked={categories.includes(code)} onChange={event => setCategories(current => (event.target.checked ? [...current, code] : current.filter(item => item !== code)))} />
        ))}
        {errors.categories ? <p role="alert">{errors.categories}</p> : null}
      </fieldset>
      <Button type="submit" variant={vehicle ? "secondary" : "primary"} loading={state === "pending"} disabled={!hydrated}>
        {vehicle ? "Enregistrer le véhicule" : "Ajouter le véhicule"}
      </Button>
    </form>
  );
}
