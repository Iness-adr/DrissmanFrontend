"use client";

import { Funnel } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useTransition, type FormEvent } from "react";
import { formatMoney } from "@/shared/lib";
import { Alert, Button, Checkbox, Select } from "@/shared/ui";
import { MAX_PRICE, MAX_RADIUS_KM, parseSearch, searchHref, SORT_CHOICES, type SiteSearch, type SortChoice } from "../model/params";
import styles from "./SearchForm.module.css";

export const SEARCH_FORM_ID = "search-filters";

export type SearchFormProps = {
  search: SiteSearch;
  categories: { code: string; label: string }[];
  locations: { city: string; districts: string[] }[];
};

const RATINGS = [
  { value: "", label: "Toutes les notes" },
  { value: "3", label: "3 et plus" },
  { value: "4", label: "4 et plus" },
  { value: "4.5", label: "4.5 et plus" }
];

/** Liste « Trier par », placée au-dessus des résultats mais rattachée au formulaire. */
export function SortSelect({ value }: { value: SortChoice }) {
  return (
    <Select
      key={value}
      label="Ordre des résultats"
      name="tri"
      form={SEARCH_FORM_ID}
      defaultValue={value}
      options={SORT_CHOICES}
      onChange={event => event.target.form?.requestSubmit()}
    />
  );
}

/**
 * Colonne « Filtres » (maquette 10). Formulaire GET : chaque changement met à jour l'adresse ;
 * sans JavaScript, le bouton « Appliquer les filtres » l'envoie.
 */
export function SearchForm({ search, categories, locations }: SearchFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [price, setPrice] = useState(search.maxPrice ?? MAX_PRICE);
  const [radius, setRadius] = useState(search.position?.radiusKm ?? MAX_RADIUS_KM);
  const [locationError, setLocationError] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const districts = [...new Set(locations.filter(item => !search.city || item.city === search.city).flatMap(item => item.districts))].sort();

  function read(form: HTMLFormElement): SiteSearch {
    const data = new FormData(form);
    const values: Record<string, string | string[]> = {};
    for (const key of new Set(data.keys())) {
      const all = data.getAll(key).map(String);
      values[key] = key === "permis" ? all : (all[0] ?? "");
    }
    return { ...parseSearch(values), page: 0 };
  }

  function apply(form: HTMLFormElement) {
    const href = searchHref(read(form));
    startTransition(() => router.push(href, { scroll: false }));
  }

  // Un filtre choisi avant la fin du chargement n'a déclenché aucun événement : il est appliqué à l'arrivée.
  const applyEarlyChoice = useEffectEvent(() => {
    if (formRef.current && searchHref(read(formRef.current)) !== searchHref({ ...search, page: 0 })) apply(formRef.current);
  });
  useEffect(() => applyEarlyChoice(), []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply(event.currentTarget);
  }

  /** Le rayon n'a de sens qu'autour d'une position : on la demande au premier usage du curseur. */
  function applyRadius(form: HTMLFormElement) {
    setLocationError(false);
    if (search.position) return apply(form);
    if (!navigator.geolocation) return setLocationError(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // Trois décimales (environ 100 m) : l'adresse est partageable, la position exacte n'y figure pas.
        const round = (value: number) => Math.round(value * 1000) / 1000;
        router.push(searchHref({ ...read(form), position: { latitude: round(coords.latitude), longitude: round(coords.longitude), radiusKm: radius } }), { scroll: false });
      },
      () => setLocationError(true),
      { timeout: 10_000 }
    );
  }

  return (
    <form
      ref={formRef}
      id={SEARCH_FORM_ID}
      action="/sites"
      role="search"
      aria-label="Filtres"
      className={styles.form}
      onSubmit={submit}
      onChange={event => {
        // Les curseurs ne s'appliquent qu'au relâchement.
        const target = event.target as EventTarget & { type?: string };
        if (target.type !== "range") apply(event.currentTarget);
      }}
    >
      <div className={styles.head}>
        <h2>
          <Funnel size={18} aria-hidden="true" focusable="false" />
          Filtres
        </h2>
        <Link href="/sites">Réinitialiser</Link>
      </div>
      <p role="status" className={styles.pending}>
        {pending ? "Mise à jour des résultats…" : ""}
      </p>
      <Select label="Ville" name="ville" defaultValue={search.city ?? ""} options={[{ value: "", label: "Toutes les villes" }, ...locations.map(item => ({ value: item.city, label: item.city }))]} />
      <Select label="Quartier" name="quartier" defaultValue={search.district ?? ""} options={[{ value: "", label: "Tous les quartiers" }, ...districts.map(value => ({ value, label: value }))]} />
      {search.position ? (
        <>
          <input type="hidden" name="lat" value={search.position.latitude} />
          <input type="hidden" name="lng" value={search.position.longitude} />
        </>
      ) : null}
      <label className={styles.range}>
        <span className={styles.legend}>Rayon de recherche</span>
        <input
          type="range"
          name={search.position ? "rayon" : undefined}
          min={1}
          max={MAX_RADIUS_KM}
          value={radius}
          aria-valuetext={`${radius} km`}
          onChange={event => setRadius(Number(event.target.value))}
          onPointerUp={event => applyRadius(event.currentTarget.form!)}
          onKeyUp={event => event.key.startsWith("Arrow") && applyRadius(event.currentTarget.form!)}
        />
        <span className={styles.bounds}>
          <span>0 km</span>
          <span>{search.position ? `${radius} km` : `${MAX_RADIUS_KM} km`}</span>
        </span>
      </label>
      {locationError ? <Alert variant="warning">Position indisponible. Recherchez par ville ou par quartier.</Alert> : null}
      {categories.length > 0 ? (
        <fieldset className={styles.group}>
          <legend className={styles.legend}>Catégorie de permis</legend>
          {categories.map(item => (
            <Checkbox key={item.code} label={`Permis ${item.code}`} name="permis" value={item.code} defaultChecked={search.categories.includes(item.code as "A")} />
          ))}
        </fieldset>
      ) : null}
      <label className={styles.range}>
        <span className={styles.legend}>Fourchette de prix</span>
        <span className={styles.bounds}>
          <span>0 FCFA</span>
          <span>{formatMoney(price)}</span>
        </span>
        <input
          type="range"
          name="prix"
          min={0}
          max={MAX_PRICE}
          step={10_000}
          value={price}
          aria-valuetext={`Jusqu’à ${formatMoney(price)}`}
          onChange={event => setPrice(Number(event.target.value))}
          onPointerUp={event => apply(event.currentTarget.form!)}
          onKeyUp={event => event.key.startsWith("Arrow") && apply(event.currentTarget.form!)}
        />
      </label>
      <div>
        <span className={styles.stars} aria-hidden="true">
          ★★★★★
        </span>
        <Select label="Note minimale" name="note" defaultValue={search.minRating ? String(search.minRating) : ""} options={RATINGS} />
      </div>
      <Checkbox label="Frais d’examen inclus" name="examen" value="1" defaultChecked={search.examFeeIncluded} />
      <Checkbox label="Paiement échelonné" name="echelonne" value="1" defaultChecked={search.installments} />
      <Checkbox label="Ouvert maintenant" name="ouvert" value="1" defaultChecked={search.openNow} />
      <Checkbox label="Établissement vérifié" name="verifie" value="1" defaultChecked={search.verified} />
      <noscript>
        <Button type="submit" variant="secondary">
          Appliquer les filtres
        </Button>
      </noscript>
    </form>
  );
}
