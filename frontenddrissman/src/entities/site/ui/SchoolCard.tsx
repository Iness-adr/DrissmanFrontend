import { ArrowRight, Check, MapPin, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { PublicSiteSummary } from "@/shared/api";
import { formatCount, formatRating } from "../model/format";
import { formatMoney } from "@/shared/lib";
import { WheelIcon } from "./WheelIcon";
import styles from "./SchoolCard.module.css";

/** Seules une adresse du site ou une adresse web sont affichées. */
const safePhoto = (url: string | undefined) => (url && /^(https?:\/\/|\/(?!\/))/.test(url) ? url : null);

export function SchoolCard({ site, layout = "grid" }: { site: PublicSiteSummary; layout?: "grid" | "list" }) {
  const photo = safePhoto(site.photoUrl);
  return (
    <article className={layout === "list" ? `${styles.card} ${styles.row}` : styles.card}>
      <div className={styles.photo}>
        {photo ? <Image src={photo} alt="" fill sizes="(max-width: 48rem) 100vw, 20rem" /> : null}
        {site.verified ? (
          <span className={styles.badge}>
            <Check size={14} strokeWidth={3} aria-hidden="true" focusable="false" />
            Vérifiée
          </span>
        ) : null}
      </div>
      <div className={styles.cardBody}>
        <div className={styles.identity}>
          <span className={styles.logo}>
            <WheelIcon />
          </span>
          <h2 className={styles.name}>{site.name}</h2>
        </div>
        {site.averageRating !== undefined ? (
          <p className={styles.line}>
            <Star size={18} className={styles.star} aria-hidden="true" focusable="false" />
            <strong>
              <span className="sr-only">Note : </span>
              {formatRating(site.averageRating)}
            </strong>
            <span>({formatCount(site.reviewCount ?? 0)} avis)</span>
          </p>
        ) : (
          <p className={styles.line}>Pas encore d’avis</p>
        )}
        <p className={styles.line}>
          <MapPin size={16} aria-hidden="true" focusable="false" />
          {[site.district, site.city].filter(Boolean).join(", ")}
        </p>
        {site.startingPrice ? (
          <p className={styles.price}>
            À partir de <strong>{formatMoney(site.startingPrice.amount)}</strong>
          </p>
        ) : null}
        <Link href={`/sites/${site.id}`} className={styles.cardLink} aria-label={`Voir la fiche : ${site.name}`}>
          Voir la fiche
          <ArrowRight size={16} aria-hidden="true" focusable="false" />
        </Link>
      </div>
    </article>
  );
}
