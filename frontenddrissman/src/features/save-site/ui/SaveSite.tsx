"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { ApiError, ifMatchHeaders, toApiError, updateSite, withEtag, type Site, type SiteUpdate } from "@/shared/api";
import { cx, useHydrated } from "@/shared/lib";
import { ApiErrorPanel, Button, Field, pageStyles as styles, validateRanges, WeekRanges } from "@/shared/ui";
import local from "./SaveSite.module.css";

type Values = { name: string; line: string; district: string; city: string; phone: string; email: string };
type Props = {
  site: Site;
  etag: string | null;
  /** Le gérant modifie horaires, adresse et contacts (GER-001) ; le nom relève du super-gérant (SG-002). */
  canRename?: boolean;
};

/** updateSite (`If-Match`) – GER-001, SG-002. La vitrine affiche les mêmes informations. */
export function SaveSite({ site, etag, canRename = false }: Props) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [values, setValues] = useState<Values>({ name: site.name, line: site.address.line, district: site.address.district ?? "", city: site.address.city, phone: site.phone, email: site.email ?? "" });
  const [ranges, setRanges] = useState(site.openingHours.map(({ day, opensAt, closesAt }) => ({ day, from: opensAt, to: closesAt })));
  const [errors, setErrors] = useState<Partial<Record<keyof Values | "hours", string>>>({});
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");
  const [error, setError] = useState<ApiError | null>(null);
  // La version lue sert au premier envoi, puis celle que chaque enregistrement renvoie.
  const [version, setVersion] = useState(etag);
  const bind = (key: keyof Values) => ({
    value: values[key],
    error: errors[key],
    onChange: (event: { target: { value: string } }) => {
      setState("idle");
      setValues(current => ({ ...current, [key]: event.target.value }));
    }
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const clean = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()])) as Values;
    const hours = validateRanges(ranges);
    // Le contrat ne permet pas d'effacer un e-mail déjà enregistré.
    const emailMissing = !clean.email && Boolean(site.email);
    const next = {
      ...(clean.name ? {} : { name: "Indiquez le nom du site." }),
      ...(clean.line ? {} : { line: "Indiquez l’adresse." }),
      ...(clean.city ? {} : { city: "Indiquez la ville." }),
      ...(clean.phone ? {} : { phone: "Indiquez le téléphone." }),
      ...(emailMissing || (clean.email && !z.email().safeParse(clean.email).success) ? { email: "Indiquez une adresse e-mail valide." } : {}),
      ...(hours ? { hours } : {})
    };
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    const body: SiteUpdate = {
      ...(canRename ? { name: clean.name } : {}),
      address: { ...(site.address.location ? { location: site.address.location } : {}), line: clean.line, city: clean.city, ...(clean.district ? { district: clean.district } : {}) },
      phone: clean.phone,
      ...(clean.email ? { email: clean.email } : {}),
      openingHours: ranges.map(({ day, from, to }) => ({ day, opensAt: from, closesAt: to }))
    };
    setState("pending");
    setError(null);
    try {
      const saved = await withEtag(updateSite({ path: { siteId: site.id }, body, headers: ifMatchHeaders(version ?? "") }));
      setVersion(saved.etag);
      setState("done");
      router.refresh();
    } catch (caught) {
      setState("idle");
      setError(caught instanceof ApiError ? caught : toApiError(undefined, 0));
    }
  }

  return (
    <form onSubmit={submit} noValidate className={styles.list} aria-label="Modifier la fiche du site">
      {/* Fiche modifiée ailleurs : la page est relue entièrement, pour ne pas écraser l'autre saisie. */}
      {error ? <ApiErrorPanel error={error} onRetry={() => window.location.reload()} /> : null}
      {canRename ? <Field label="Nom du site" required {...bind("name")} /> : null}
      <Field label="Adresse" required {...bind("line")} help={site.address.location ? "Le repère sur la carte ne se déplace pas avec l’adresse." : undefined} />
      <Field label="Quartier" {...bind("district")} />
      <Field label="Ville" required {...bind("city")} />
      <Field label="Téléphone" type="tel" required {...bind("phone")} />
      <Field label="E-mail" type="email" {...bind("email")} />
      <fieldset className={cx(styles.list, local.hours)}>
        <legend>Horaires d’ouverture</legend>
        <WeekRanges
          ranges={ranges}
          onChange={next => {
            setState("idle");
            setRanges(next);
          }}
        />
        {errors.hours ? <p role="alert">{errors.hours}</p> : null}
      </fieldset>
      {state === "done" ? <p role="status">Fiche enregistrée.</p> : null}
      <Button type="submit" variant="primary" loading={state === "pending"} disabled={!hydrated}>
        Enregistrer la fiche
      </Button>
    </form>
  );
}
