import Link from "next/link";
import { getSiteAbsences } from "@/entities/absence/server";
import { getSiteOffers } from "@/entities/catalog/server";
import { countSiteEnrollments } from "@/entities/dossier-queue/server";
import { getSiteLessons } from "@/entities/planning/server";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { todayRange } from "@/shared/lib";
import { EmptyState, pageStyles as styles } from "@/shared/ui";

/** Compteurs tirés des listes (décision 7). */
export async function ManagerHomePage() {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const { from, to } = todayRange(1);
  const [toActivate, lessons, drafts, absences] = await Promise.all([
    countSiteEnrollments(active.id, { status: "SUBMITTED", fileStatus: "COMPLETE" }),
    getSiteLessons(active.id, { from, to }, 0, 1),
    getSiteOffers(active.id, "DRAFT", 0, 1),
    getSiteAbsences(active.id, "JUSTIFICATION_SUBMITTED", 0, 1)
  ]);
  const cards = [
    { title: "Inscriptions à activer", count: toActivate, href: "/gerant/inscriptions" },
    { title: "Séances du jour", count: lessons.totalItems, href: "/gerant/planning" },
    { title: "Offres en brouillon", count: drafts.totalItems, href: "/gerant/offres?status=DRAFT" }
  ];
  return (
    <div className={styles.page}>
      <h1>Gestion • {active.label}</h1>
      <ul className={styles.grid}>
        {cards.map(card => (
          <li key={card.href} className={styles.panel}>
            <Link href={card.href}>
              {card.title} : {card.count}
            </Link>
          </li>
        ))}
        <li className={styles.panel}>Justificatifs en attente du secrétariat : {absences.totalItems}</li>
      </ul>
    </div>
  );
}
