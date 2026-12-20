import { BadgeCheck, Star } from "lucide-react";
import { formatRating } from "../model/format";
import styles from "./Site.module.css";

/** Badge « Vérifié », note moyenne et nombre d'avis : seulement ce que le backend fournit. */
export function SiteBadges({ verified, averageRating, reviewCount }: { verified: boolean; averageRating?: number; reviewCount?: number }) {
  const rated = averageRating !== undefined && reviewCount !== undefined && reviewCount > 0;
  if (!verified && !rated) return null;
  return (
    <p className={styles.badges}>
      {verified ? (
        <span className={styles.verified}>
          <BadgeCheck size={16} aria-hidden="true" focusable="false" />
          Vérifié
        </span>
      ) : null}
      {rated ? (
        <span className={styles.rating}>
          <Star size={16} aria-hidden="true" focusable="false" />
          {formatRating(averageRating)} / 5 ({reviewCount} avis)
        </span>
      ) : null}
    </p>
  );
}
