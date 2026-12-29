import { LayoutGrid, List, RotateCcw } from "lucide-react";
import Link from "next/link";
import { findOffers, OfferCard } from "@/entities/offer";
import { findSites, getLicenceCategories, getLocations, SchoolCard } from "@/entities/site";
import { Button, Checkbox, EmptyState, FilterPanel, NumberedPagination, Select } from "@/shared/ui";
import { DIRECTORY_PATH, directoryHref, parseDirectory, type DirectoryParams } from "../model/params";
import styles from "./SchoolDirectoryPage.module.css";

const PAGE_SIZE = 6;

/** Liste des auto-écoles et de leurs offres, filtrée par ville et par permis. La recherche détaillée se fait sur la carte. */
export async function SchoolDirectoryPage({ params }: { params: DirectoryParams }) {
  const search = parseDirectory(params);
  const schoolsTab = search.tab === "ecoles";
  // L'onglet inactif ne sert qu'à son compteur. Les filtres sont appliqués par le serveur.
  const cityFilter = search.city ? { city: search.city } : {};
  const [{ page: schools }, offers, locations, categories] = await Promise.all([
    findSites({ ...cityFilter, ...(search.categories.length > 0 ? { licenceCategories: search.categories } : {}), sort: "relevance", page: schoolsTab ? search.page : 0, size: schoolsTab ? PAGE_SIZE : 1 }),
    findOffers({ ...cityFilter, page: schoolsTab ? 0 : search.page, size: schoolsTab ? 1 : PAGE_SIZE }),
    getLocations(),
    getLicenceCategories()
  ]);
  const total = schoolsTab ? schools.totalItems : offers.totalItems;
  const layout = search.view === "liste" ? styles.list : styles.grid;
  const tabs = [
    { key: "ecoles", label: `Auto-écoles (${schools.totalItems})` },
    { key: "offres", label: `Offres (${offers.totalItems})` }
  ] as const;
  const views = [
    { key: "grille", label: "Grille", Icon: LayoutGrid },
    { key: "liste", label: "Liste", Icon: List }
  ] as const;

  return (
    <main className={styles.home}>
      <header className={styles.intro}>
        <h1>Les auto-écoles</h1>
        <p>Choisissez une auto-école, découvrez sa présentation puis ses offres. Pour chercher autour de vous, utilisez la <Link href="/sites">carte</Link>.</p>
      </header>

      <div className={styles.toolbar}>
        <nav aria-label="Type de résultats" className={styles.tabs}>
          {tabs.map(tab => (
            <Link key={tab.key} href={directoryHref({ ...search, tab: tab.key, page: 0 })} className={styles.tab} aria-current={search.tab === tab.key ? "page" : undefined}>
              {tab.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Affichage" className={styles.views}>
          {views.map(({ key, label, Icon }) => (
            <Link key={key} href={directoryHref({ ...search, view: key })} className={styles.view} aria-current={search.view === key ? "true" : undefined}>
              <Icon size={16} aria-hidden="true" focusable="false" />
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <div className={styles.columns}>
        <FilterPanel>
          {/* Formulaire GET : fonctionne sans JavaScript. La clé le réinitialise quand l'adresse change. */}
          {/* Formulaire GET : fonctionne sans JavaScript. La clé le réinitialise quand l'adresse change. */}
          <form action={DIRECTORY_PATH} method="get" className={styles.filters} aria-labelledby="filtres-titre" key={directoryHref(search)}>
            <h2 id="filtres-titre">Filtres</h2>
            {search.tab === "offres" ? <input type="hidden" name="onglet" value="offres" /> : null}
            {search.view === "liste" ? <input type="hidden" name="vue" value="liste" /> : null}
            <Select label="Ville" name="ville" defaultValue={search.city} options={[{ value: "", label: "Toutes les villes" }, ...locations.map(item => ({ value: item.city, label: item.city }))]} />
            {schoolsTab ? (
              <fieldset className={styles.permits}>
                <legend>Permis</legend>
                {categories.map(category => (
                  <Checkbox key={category.code} label={category.label} name="permis" value={category.code} defaultChecked={search.categories.includes(category.code)} />
                ))}
              </fieldset>
            ) : null}
            <hr className={styles.separator} />
            <Button type="submit" variant="primary">
              Appliquer les filtres
            </Button>
            <Link href={directoryHref({ ...search, city: "", categories: [], page: 0 })} className={styles.reset}>
              <RotateCcw size={16} aria-hidden="true" focusable="false" />
              Réinitialiser
            </Link>
          </form>
        </FilterPanel>

        <div className={styles.results}>
          {total === 0 ? (
            <EmptyState
              title="Aucun résultat"
              description="Élargissez la recherche ou réinitialisez les filtres."
              action={<Link href={DIRECTORY_PATH}>Voir toutes les auto-écoles</Link>}
            />
          ) : schoolsTab ? (
            <ul className={layout}>
              {schools.items.map(site => (
                <li key={site.id}>
                  <SchoolCard site={site} layout={search.view === "liste" ? "list" : "grid"} />
                </li>
              ))}
            </ul>
          ) : (
            <ul className={layout}>
              {offers.items.map(offer => (
                <li key={offer.id}>
                  <OfferCard offer={offer} />
                </li>
              ))}
            </ul>
          )}
          <NumberedPagination page={search.page} size={PAGE_SIZE} totalItems={total} hrefFor={page => directoryHref({ ...search, page })} />
        </div>
      </div>
    </main>
  );
}
