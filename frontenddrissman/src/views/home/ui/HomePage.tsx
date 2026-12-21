import { ChevronLeft, ChevronRight, LayoutGrid, List, RotateCcw, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { findOffers, OfferCard } from "@/entities/offer";
import { findSites, getLocations } from "@/entities/site";
import { cx } from "@/shared/lib";
import { Button, Checkbox, EmptyState, Select } from "@/shared/ui";
import { homeHref, pageNumbers, parseHome, RATING_CHOICES, type HomeParams, type HomeSearch } from "../model/params";
import { SchoolCard } from "./SchoolCard";
import styles from "./HomePage.module.css";

const PAGE_SIZE = 6;

function Pages({ search, total }: { search: HomeSearch; total: number }) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) return null;
  const current = search.page + 1;
  const to = (page: number) => homeHref({ ...search, page: page - 1 });
  const arrow = (page: number, label: string, icon: React.ReactNode) =>
    page >= 1 && page <= pages ? (
      <Link href={to(page)} className={cx(styles.page, styles.arrow)} aria-label={label}>
        {icon}
      </Link>
    ) : (
      <span className={cx(styles.page, styles.arrow, styles.pageOff)} aria-hidden="true">
        {icon}
      </span>
    );
  return (
    <nav aria-label="Pagination" className={styles.pages}>
      {arrow(current - 1, "Page précédente", <ChevronLeft size={16} aria-hidden="true" />)}
      {pageNumbers(current, pages).map((page, index) =>
        page === null ? (
          <span key={`gap-${index}`}>…</span>
        ) : (
          <Link key={page} href={to(page)} className={styles.page} aria-label={`Page ${page}`} aria-current={page === current ? "page" : undefined}>
            {page}
          </Link>
        )
      )}
      {arrow(current + 1, "Page suivante", <ChevronRight size={16} aria-hidden="true" />)}
    </nav>
  );
}

/** Accueil : marché des auto-écoles (maquette 05, en haut à droite). */
export async function HomePage({ params }: { params: HomeParams }) {
  const search = parseHome(params);
  const filters = {
    ...(search.city ? { city: search.city } : {}),
    ...(search.district ? { district: search.district } : {}),
    ...(Number(search.minRating) > 0 ? { minRating: Number(search.minRating) } : {}),
    ...(search.verified ? { verified: true } : {}),
    ...(search.installments ? { installments: true } : {})
  };
  const schoolsTab = search.tab === "ecoles";
  // L'onglet inactif ne sert qu'à son compteur. Les filtres « maquette » sont appliqués par le serveur.
  const [{ page: schools }, offers, locations] = await Promise.all([
    findSites({ ...filters, sort: "relevance", page: schoolsTab ? search.page : 0, size: schoolsTab ? PAGE_SIZE : 1 }),
    findOffers({ ...filters, page: schoolsTab ? 0 : search.page, size: schoolsTab ? 1 : PAGE_SIZE }),
    getLocations()
  ]);
  const districts = [...new Set(locations.filter(item => !search.city || item.city === search.city).flatMap(item => item.districts))].sort();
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
      <div className={styles.hero}>
        <Image src="/images/showcase/hero-city.jpg" alt="" fill priority sizes="100vw" />
        {/* Monument de la Réunification, fondu à droite comme sur la maquette. */}
        <div className={styles.monument}>
          <Image src="/images/showcase/hero-monument.jpg" alt="" fill priority sizes="(max-width: 60rem) 1px, 45vw" />
        </div>
        <div className={styles.heroText}>
          <h1>
            Notre marketplace
            <br />
            d’auto-écoles au Cameroun
          </h1>
          <p>Des établissements fiables, des offres adaptées à vos besoins.</p>
        </div>
      </div>

      <div className={styles.toolbar}>
        <nav aria-label="Type de résultats" className={styles.tabs}>
          {tabs.map(tab => (
            <Link key={tab.key} href={homeHref({ ...search, tab: tab.key, page: 0 })} className={styles.tab} aria-current={search.tab === tab.key ? "page" : undefined}>
              {tab.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Affichage" className={styles.views}>
          {views.map(({ key, label, Icon }) => (
            <Link key={key} href={homeHref({ ...search, view: key })} className={styles.view} aria-current={search.view === key ? "true" : undefined}>
              <Icon size={16} aria-hidden="true" focusable="false" />
              {label}
            </Link>
          ))}
        </nav>
      </div>

      <div className={styles.columns}>
        {/* Formulaire GET : fonctionne sans JavaScript. La clé le réinitialise quand l'adresse change. */}
        <form action="/" method="get" className={styles.filters} aria-labelledby="filtres-titre" key={homeHref(search)}>
          <h2 id="filtres-titre">Filtres</h2>
          <input type="hidden" name="filtres" value="1" />
          {search.tab === "offres" ? <input type="hidden" name="onglet" value="offres" /> : null}
          {search.view === "liste" ? <input type="hidden" name="vue" value="liste" /> : null}
          <Select label="Ville" name="ville" defaultValue={search.city} options={[{ value: "", label: "Toutes les villes" }, ...locations.map(item => ({ value: item.city, label: item.city }))]} />
          <Select label="Quartier" name="quartier" defaultValue={search.district} options={[{ value: "", label: "Tous les quartiers" }, ...districts.map(value => ({ value, label: value }))]} />
          <div className={styles.rating}>
            <span className={styles.stars} aria-hidden="true">
              {[1, 2, 3, 4, 5].map(star => (
                <Star key={star} size={16} className={styles.star} />
              ))}
            </span>
            <Select label="Note minimale" name="note" defaultValue={search.minRating} options={RATING_CHOICES} />
          </div>
          <Checkbox label="Établissement vérifié" name="verifie" value="1" defaultChecked={search.verified} />
          <Checkbox label="Paiement échelonné" name="echelonne" value="1" defaultChecked={search.installments} />
          <hr className={styles.separator} />
          <Button type="submit" variant="primary">
            Appliquer les filtres
          </Button>
          <Link href="/" className={styles.reset}>
            <RotateCcw size={16} aria-hidden="true" focusable="false" />
            Réinitialiser
          </Link>
        </form>

        <div className={styles.results}>
          {total === 0 ? (
            <EmptyState title="Aucun résultat" description="Élargissez la recherche ou réinitialisez les filtres." />
          ) : schoolsTab ? (
            <ul className={layout}>
              {schools.items.map(site => (
                <li key={site.id}>
                  <SchoolCard site={site} />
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
          <Pages search={search} total={total} />
        </div>
      </div>
    </main>
  );
}
