import { Search } from "lucide-react";
import Link from "next/link";
import { countSiteEnrollments, getSiteEnrollments } from "@/entities/dossier-queue/server";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { getStatusDefinition } from "@/shared/theme";
import { Button, EmptyState, Pagination, Select, pageStyles as styles } from "@/shared/ui";
import { DossierTable } from "@/widgets/dossier-table";
import { dossiersHref, ENROLLMENT_STATUSES, FILE_STATUSES, type DossierFilters } from "../model/filters";
import local from "./SiteDossiersPage.module.css";

const PAGE_SIZE = 20;
const options = (values: readonly string[]) => [{ value: "", label: "Tous" }, ...values.map(value => ({ value, label: getStatusDefinition(value).label }))];

export async function SiteDossiersPage({ filters, page }: { filters: DossierFilters; page: number }) {
  const { active } = await getActiveSite(await getSessionContext(), "SECRETAIRE");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  // Les compteurs des onglets suivent la recherche et l'état d'inscription choisis.
  const base = { ...(filters.q ? { q: filters.q } : {}), ...(filters.status ? { status: filters.status } : {}), ...(filters.oldestFirst ? { oldestFirst: filters.oldestFirst } : {}) };
  const [result, total, counts] = await Promise.all([
    getSiteEnrollments(active.id, filters, page, PAGE_SIZE),
    countSiteEnrollments(active.id, base),
    Promise.all(FILE_STATUSES.map(fileStatus => countSiteEnrollments(active.id, { ...base, fileStatus })))
  ]);
  const tabs = [{ value: undefined, label: "Tous", count: total }, ...FILE_STATUSES.map((value, index) => ({ value, label: getStatusDefinition(value).label, count: counts[index] ?? 0 }))];

  return (
    <div className={styles.page}>
      <h1 className={local.title}>Dossiers d’inscription • {active.label}</h1>
      {/* Formulaire GET : les filtres sont dans l'adresse et appliqués par le serveur. */}
      <form key={dossiersHref(filters, 0)} method="get" action="/secretaire/dossiers" className={local.filters} aria-label="Filtrer les dossiers">
        <label className={local.search}>
          <span className="sr-only">Rechercher un dossier</span>
          <Search size={18} aria-hidden="true" focusable="false" />
          <input type="search" name="q" defaultValue={filters.q ?? ""} placeholder="Rechercher un dossier…" />
        </label>
        <Select label="État du dossier" name="fileStatus" defaultValue={filters.fileStatus ?? ""} options={options(FILE_STATUSES)} />
        <Select label="État de l’inscription" name="status" defaultValue={filters.status ?? ""} options={options(ENROLLMENT_STATUSES)} />
        <Select label="Ancienneté" name="tri" defaultValue={filters.oldestFirst ? "anciens" : ""} options={[{ value: "", label: "Plus récents d’abord" }, { value: "anciens", label: "Plus anciens d’abord" }]} />
        <Button type="submit" variant="secondary">
          Filtrer
        </Button>
      </form>

      <nav aria-label="Dossiers par état">
        <ul className={local.tabs}>
          {tabs.map(tab => (
            <li key={tab.label}>
              <Link href={dossiersHref({ ...base, ...(tab.value ? { fileStatus: tab.value } : {}) }, 0)} aria-current={filters.fileStatus === tab.value ? "page" : undefined}>
                {tab.label} ({tab.count})
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <p>« En attente » : dossier soumis, aucune pièce examinée. « En cours d’examen » : au moins une pièce a été validée ou rejetée.</p>

      {result.items.length === 0 ? (
        <EmptyState title="Aucun dossier" description="Aucun dossier ne correspond à ces filtres." action={<Link href="/secretaire/dossiers">Voir tous les dossiers</Link>} />
      ) : (
        <>
          <div className={local.card}>
            <DossierTable items={result.items} label="Liste des dossiers" caption="Dossiers du site" />
          </div>
          <Pagination page={page} size={PAGE_SIZE} totalItems={result.totalItems} hrefFor={target => dossiersHref(filters, target)} />
        </>
      )}
    </div>
  );
}
