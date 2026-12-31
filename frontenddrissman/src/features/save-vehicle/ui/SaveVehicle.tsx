"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, createVehicle, ifMatchHeaders, toApiError, updateVehicle, withEtag, type LicenceCode, type Vehicle } from "@/shared/api";
import { useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Checkbox, Field, pageStyles as styles, Select } from "@/shared/ui";

/** À l'ajout, le super-gérant choisit le site. Changer de site ensuite est un transfert : il attend P-15. */
type Props = { sites: { id: string; name: string }[]; vehicle?: undefined; etag?: undefined } | { sites?: undefined; vehicle: Vehicle; etag: string | null };

/** createVehicle, updateVehicle (`If-Match`) – réservés au super-gérant (décision 9). */
export function SaveVehicle({ sites, vehicle, etag }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [siteId, setSiteId] = useState(sites?.[0]?.id ?? "");
  // La version lue sert au premier envoi, puis celle que chaque enregistrement renvoie.
  const [version, setVersion] = useState(etag ?? null);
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
      if (vehicle) setVersion((await withEtag(updateVehicle({ path: { vehicleId: vehicle.id }, body, headers: ifMatchHeaders(version ?? "") }))).etag);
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
          // Fiche modifiée ailleurs : la page est relue entièrement, pour ne pas écraser l'autre saisie.
          onRetry={() => window.location.reload()}
        />
      ) : null}
      {state === "done" ? <p role="status">Véhicule enregistré.</p> : null}
      {sites ? <Select label="Site d’affectation" required value={siteId} onChange={event => setSiteId(event.target.value)} options={sites.map(site => ({ value: site.id, label: site.name }))} /> : null}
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
