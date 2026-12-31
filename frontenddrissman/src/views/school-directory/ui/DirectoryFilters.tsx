"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef } from "react";
import { Button, Checkbox, Select } from "@/shared/ui";
import { DIRECTORY_PATH, directoryHref, type DirectorySearch } from "../model/params";
import styles from "./SchoolDirectoryPage.module.css";

export type DirectoryFiltersProps = { search: DirectorySearch; cities: string[]; permits: { code: string; label: string }[] };

type Choice = Pick<DirectorySearch, "city" | "categories">;
const NONE: Choice = { city: "", categories: [] };

/** Choix affiché, ordonné pour être comparé. */
const shown = (form: HTMLFormElement) => {
  const data = new FormData(form);
  return JSON.stringify([data.get("ville") ?? "", data.getAll("permis").sort()]);
};

/** Écrit le choix dans les champs, sans passer par le rendu : pendant une navigation, React peut rejouer un état ancien. */
function fill(form: HTMLFormElement, { city, categories }: Choice) {
  for (const field of form.elements) {
    if (field instanceof HTMLSelectElement && field.name === "ville") field.value = city;
    if (field instanceof HTMLInputElement && field.name === "permis") field.checked = categories.some(code => code === field.value);
  }
}

/**
 * Formulaire GET : fonctionne sans JavaScript. Les champs suivent l'adresse tant que le visiteur n'y a pas
 * touché ; son choix reste ensuite affiché jusqu'à l'envoi ou à la remise à zéro.
 */
export function DirectoryFilters({ search, cities, permits }: DirectoryFiltersProps) {
  const address = directoryHref(search);
  const form = useRef<HTMLFormElement>(null);
  /** `null` avant le premier affichage : le visiteur a pu choisir avant la fin du chargement. */
  const touched = useRef<boolean | null>(null);

  const follow = useEffectEvent(() => {
    if (!form.current) return;
    const expected = JSON.stringify([search.city, search.tab === "ecoles" ? [...search.categories].sort() : []]);
    touched.current ??= shown(form.current) !== expected;
    if (!touched.current) fill(form.current, search);
  });
  useEffect(() => follow(), [address]);

  return (
    <form ref={form} action={DIRECTORY_PATH} method="get" className={styles.filters} aria-labelledby="filtres-titre" onChange={() => (touched.current = true)}>
      <h2 id="filtres-titre">Filtres</h2>
      {search.tab === "offres" ? <input type="hidden" name="onglet" value="offres" /> : null}
      {search.view === "liste" ? <input type="hidden" name="vue" value="liste" /> : null}
      <Select label="Ville" name="ville" defaultValue={search.city} options={[{ value: "", label: "Toutes les villes" }, ...cities.map(city => ({ value: city, label: city }))]} />
      {search.tab === "ecoles" ? (
        <fieldset className={styles.permits}>
          <legend>Permis</legend>
          {permits.map(permit => (
            <Checkbox key={permit.code} label={permit.label} name="permis" value={permit.code} defaultChecked={search.categories.some(code => code === permit.code)} />
          ))}
        </fieldset>
      ) : null}
      <hr className={styles.separator} />
      <Button type="submit" variant="primary">
        Appliquer les filtres
      </Button>
      <Link
        href={directoryHref({ ...search, ...NONE, page: 0 })}
        className={styles.reset}
        // Les champs se vident tout de suite, sans attendre la page.
        onClick={() => {
          touched.current = false;
          if (form.current) fill(form.current, NONE);
        }}
      >
        <RotateCcw size={16} aria-hidden="true" focusable="false" />
        Réinitialiser
      </Link>
    </form>
  );
}
