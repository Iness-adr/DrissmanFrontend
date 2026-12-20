import Link from "next/link";
import type { PublicSiteSummary } from "@/shared/api";
import { Card } from "@/shared/ui";
import { formatDistance } from "../model/format";
import styles from "./Site.module.css";
import { SiteBadges } from "./SiteBadges";

export function SiteCard({ site }: { site: PublicSiteSummary }) {
  return (
    <Card as="article" className={styles.card}>
      <h2 className={styles.name}>
        <Link href={`/sites/${site.id}`}>{site.name}</Link>
      </h2>
      <SiteBadges verified={site.verified} averageRating={site.averageRating} reviewCount={site.reviewCount} />
      <p>
        {[site.district, site.city].filter(Boolean).join(", ")}
        {site.distanceMeters !== undefined ? ` • ${formatDistance(site.distanceMeters)}` : ""}
      </p>
      <p className={styles.categories}>Permis {site.licenceCategories.join(", ")}</p>
    </Card>
  );
}
