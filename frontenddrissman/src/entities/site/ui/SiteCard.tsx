import { BadgeCheck, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { PublicSiteSummary } from "@/shared/api";
import { formatMoney } from "@/shared/lib";
import { formatCount, formatDistance, formatRating } from "../model/format";
import styles from "./SiteCard.module.css";

/** Carte de résultat de la recherche (maquette 10). */
export function SiteCard({ site }: { site: PublicSiteSummary }) {
  return (
    <article className={styles.card}>
      <div className={styles.photo}>{site.photoUrl?.startsWith("/") ? <Image src={site.photoUrl} alt="" fill sizes="14rem" /> : null}</div>
      <div className={styles.body}>
        <div className={styles.head}>
          <h3 className={styles.name}>
            <Link href={`/sites/${site.id}`}>{site.name}</Link>
          </h3>
          {site.verified ? (
            <span className={styles.verified}>
              <BadgeCheck size={14} aria-hidden="true" focusable="false" />
              Vérifiée
            </span>
          ) : null}
        </div>
        {site.averageRating !== undefined ? (
          <p className={styles.rating}>
            <Star size={16} aria-hidden="true" focusable="false" />
            <strong>{formatRating(site.averageRating)}</strong>
            <span>({formatCount(site.reviewCount ?? 0)} avis)</span>
          </p>
        ) : null}
        <p>
          {[site.district, site.city].filter(Boolean).join(", ")}
          {site.distanceMeters !== undefined ? ` • ${formatDistance(site.distanceMeters)}` : ""}
        </p>
        {site.startingPrice ? (
          <p className={styles.price}>
            À partir de <strong>{formatMoney(site.startingPrice.amount)}</strong>
          </p>
        ) : null}
      </div>
    </article>
  );
}
