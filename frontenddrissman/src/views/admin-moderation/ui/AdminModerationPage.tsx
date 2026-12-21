import { getModerationQueue } from "@/entities/platform/server";
import { ModerateReview } from "@/features/moderate-review";
import { formatDate } from "@/shared/lib";
import { dashboardStyles as styles, EmptyState, Pagination, StatusBadge } from "@/shared/ui";

const PAGE_SIZE = 10;

export async function AdminModerationPage({ page }: { page: number }) {
  const list = await getModerationQueue("REPORTED", page, PAGE_SIZE);

  return (
    <div className={styles.page}>
      <h1>Modération des avis</h1>
      <p>
        {list.totalItems.toLocaleString("fr-FR")} avis {list.totalItems > 1 ? "signalés" : "signalé"} à traiter.
      </p>
      {list.items.length === 0 ? <EmptyState title="Rien à modérer" description="Aucun avis signalé." /> : null}
      {list.items.map(review => (
        <article key={review.id} className={styles.panel}>
          <header className={styles.head}>
            <h2>
              Note {review.rating}/5 du {formatDate(review.createdAt)}
            </h2>
            <StatusBadge status={review.status} />
          </header>
          <p>{review.comment ?? "Avis sans commentaire."}</p>
          <p>Motifs du signalement : {review.reportReasons.join(" ; ") || "non précisés"}</p>
          <ModerateReview reviewId={review.id} about={`avis du ${formatDate(review.createdAt)}`} />
        </article>
      ))}
      <Pagination page={page} size={PAGE_SIZE} totalItems={list.totalItems} hrefFor={target => `/admin/moderation?page=${target}`} />
    </div>
  );
}
