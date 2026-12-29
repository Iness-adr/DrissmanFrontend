import Image from "next/image";
import Link from "next/link";
import { findSites, getLicenceCategories, getLocations, SiteCard } from "@/entities/site";
import { parseSearch, PAGE_SIZE, SearchForm, searchHref, SortSelect, toSiteQuery } from "@/features/search-sites";
import { Alert, EmptyState, FilterPanel, NumberedPagination } from "@/shared/ui";
import { SitesMap, type MapPoint } from "@/widgets/sites-map";
import styles from "./SiteSearchPage.module.css";

/** Recherche avec carte (maquette 10, en haut à gauche). */
export async function SiteSearchPage({ params }: { params: Record<string, string | string[] | undefined> }) {
  const search = parseSearch(params);
  const [{ page, mapUnavailable }, categories, locations] = await Promise.all([findSites(toSiteQuery(search)), getLicenceCategories(), getLocations()]);
  const points: MapPoint[] = page.items.flatMap(site =>
    site.location
      ? [{ id: site.id, name: site.name, ...site.location, photoUrl: site.photoUrl, rating: site.averageRating, reviews: site.reviewCount, price: site.startingPrice?.amount }]
      : []
  );

  return (
    <main className={styles.search}>
      <div className={styles.hero}>
        <Image src="/images/showcase/formation-en-ville.jpg" alt="" fill priority sizes="100vw" />
        <div>
          <h1>
            Trouvez une auto-école <br />
            près de chez vous
          </h1>
          <p>Utilisez nos filtres pour trouver l’auto-école idéale</p>
        </div>
      </div>
      <div className={styles.columns}>
        {/* La clé remet le formulaire à l'état de l'adresse (lien « Réinitialiser », retour arrière). */}
        <FilterPanel className={styles.filters}>
          <SearchForm key={searchHref({ ...search, page: 0 })} search={search} categories={categories} locations={locations} />
        </FilterPanel>
        <section className={styles.results} aria-label="Résultats">
          {mapUnavailable ? (
            <Alert variant="warning">
              La carte et la recherche autour de vous sont momentanément indisponibles. Recherchez par ville ou par quartier.
            </Alert>
          ) : null}
          <div className={styles.bar}>
            <h2>
              {page.totalItems} résultat{page.totalItems > 1 ? "s" : ""} trouvé{page.totalItems > 1 ? "s" : ""}
            </h2>
            <SortSelect value={search.sort} />
          </div>
          {page.items.length === 0 ? (
            <EmptyState
              title="Aucune auto-école trouvée"
              description="Élargissez la recherche : autre ville, autre quartier ou rayon plus grand."
              action={<Link href="/sites">Effacer les critères</Link>}
            />
          ) : (
            <ul className={styles.list}>
              {page.items.map(site => (
                <li key={site.id}>
                  <SiteCard site={site} />
                </li>
              ))}
            </ul>
          )}
          <NumberedPagination page={search.page} size={PAGE_SIZE} totalItems={page.totalItems} hrefFor={target => searchHref({ ...search, page: target })} />
        </section>
        {/* Service cartographique en panne (MAP_SERVICE_UNAVAILABLE) : la liste seule. */}
        {mapUnavailable ? null : (
          <div className={styles.map}>
            <SitesMap points={points} label="Carte des auto-écoles" />
          </div>
        )}
      </div>
    </main>
  );
}
