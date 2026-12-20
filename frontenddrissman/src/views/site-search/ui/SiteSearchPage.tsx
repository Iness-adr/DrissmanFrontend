import Link from "next/link";
import { findSites, getLicenceCategories, SiteCard } from "@/entities/site";
import { parseSearch, PAGE_SIZE, SearchForm, searchHref, toSiteQuery } from "@/features/search-sites";
import { Alert, EmptyState, Pagination, pageStyles as styles } from "@/shared/ui";

export async function SiteSearchPage({ params }: { params: Record<string, string | string[] | undefined> }) {
  const search = parseSearch(params);
  const [{ page, mapUnavailable }, categories] = await Promise.all([findSites(toSiteQuery(search)), getLicenceCategories()]);

  return (
    <main className={styles.page}>
      <h1>Auto-écoles{search.city ? ` à ${search.city}` : ""}</h1>
      <div className={styles.panel}>
        <SearchForm search={search} categories={categories} />
      </div>
      {mapUnavailable ? (
        <Alert variant="warning">La recherche autour de vous est momentanément indisponible. Recherchez par ville ou par quartier.</Alert>
      ) : null}
      <div className={styles.row}>
        <p>
          {page.totalItems} résultat{page.totalItems > 1 ? "s" : ""}
        </p>
        <nav aria-label="Affichage" className={styles.row}>
          {(["grille", "liste"] as const).map(view => (
            <Link key={view} href={searchHref({ ...search, view })} aria-current={search.view === view ? "true" : undefined}>
              {view === "grille" ? "Grille" : "Liste"}
            </Link>
          ))}
        </nav>
      </div>
      {page.items.length === 0 ? (
        <EmptyState
          title="Aucune auto-école trouvée"
          description="Élargissez la recherche : autre ville, autre quartier ou rayon plus grand."
          action={<Link href="/sites">Effacer les critères</Link>}
        />
      ) : (
        <ul className={search.view === "liste" ? styles.list : styles.grid}>
          {page.items.map(site => (
            <li key={site.id}>
              <SiteCard site={site} />
            </li>
          ))}
        </ul>
      )}
      {page.totalItems > PAGE_SIZE ? (
        <Pagination page={search.page} size={PAGE_SIZE} totalItems={page.totalItems} hrefFor={target => searchHref({ ...search, page: target })} />
      ) : null}
    </main>
  );
}
