"use client";

import { LocateFixed, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useHydrated } from "@/shared/lib";
import { Alert, Button, Field, Select } from "@/shared/ui";
import { parseSearch, RADIUS_CHOICES, searchHref, type SiteSearch } from "../model/params";
import styles from "./SearchForm.module.css";

export type SearchFormProps = {
  search: SiteSearch;
  categories: { code: string; label: string }[];
};

/** Formulaire GET : fonctionne sans JavaScript ; avec, l'adresse est nettoyée et la position proposée. */
export function SearchForm({ search, categories }: SearchFormProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [radius, setRadius] = useState(search.position?.radiusKm ?? 5);
  const [locationError, setLocationError] = useState(false);

  function fromForm(form: HTMLFormElement): SiteSearch {
    const values = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, String(value)]));
    return { ...parseSearch(values), page: 0 };
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push(searchHref(fromForm(event.currentTarget)));
  }

  function locate(form: HTMLFormElement | null) {
    if (!form) return;
    setLocationError(false);
    if (!navigator.geolocation) return setLocationError(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // Trois décimales (environ 100 m) : l'adresse est partageable, la position exacte n'y figure pas.
        const round = (value: number) => Math.round(value * 1000) / 1000;
        router.push(searchHref({ ...fromForm(form), position: { latitude: round(coords.latitude), longitude: round(coords.longitude), radiusKm: radius } }));
      },
      () => setLocationError(true),
      { timeout: 10_000 }
    );
  }

  return (
    <form action="/sites" role="search" className={styles.form} onSubmit={submit} key={searchHref(search)}>
      <Field label="Ville" name="ville" defaultValue={search.city} autoComplete="address-level2" />
      <Field label="Quartier" name="quartier" defaultValue={search.district} />
      {categories.length > 0 ? (
        <Select
          label="Catégorie de permis"
          name="permis"
          defaultValue={search.category ?? ""}
          placeholder="Toutes"
          options={categories.map(item => ({ value: item.code, label: item.label }))}
        />
      ) : null}
      {search.position ? (
        <>
          <input type="hidden" name="lat" value={search.position.latitude} />
          <input type="hidden" name="lng" value={search.position.longitude} />
        </>
      ) : null}
      {search.view === "liste" ? <input type="hidden" name="vue" value="liste" /> : null}
      <Select
        label="Rayon autour de moi"
        name="rayon"
        value={String(radius)}
        onChange={event => setRadius(Number(event.target.value))}
        options={RADIUS_CHOICES.map(km => ({ value: String(km), label: `${km} km` }))}
      />
      <div className={styles.actions}>
        <Button type="submit" variant="primary">
          <Search size={18} aria-hidden="true" focusable="false" />
          Rechercher
        </Button>
        <Button type="button" variant="tertiary" disabled={!hydrated} onClick={event => locate(event.currentTarget.form)}>
          <LocateFixed size={18} aria-hidden="true" focusable="false" />
          Autour de moi
        </Button>
      </div>
      {locationError ? <Alert variant="warning">Position indisponible. Recherchez par ville ou par quartier.</Alert> : null}
    </form>
  );
}
