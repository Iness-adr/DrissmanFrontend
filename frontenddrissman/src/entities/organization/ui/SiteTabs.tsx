import Link from "next/link";
import { dashboardStyles as styles } from "@/shared/ui";

/** « Tous les sites », puis chaque site : le choix est dans l'adresse. */
export function SiteTabs({ sites, current, path }: { sites: { id: string; name: string }[]; current: string | undefined; path: string }) {
  return (
    <nav aria-label="Choisir un site" className={styles.tabs}>
      <Link href={path} aria-current={current ? undefined : "page"}>
        Tous les sites
      </Link>
      {sites.map(site => (
        <Link key={site.id} href={`${path}?site=${site.id}`} aria-current={site.id === current ? "page" : undefined}>
          {site.name}
        </Link>
      ))}
    </nav>
  );
}
