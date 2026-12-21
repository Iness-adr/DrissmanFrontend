import { Banknote, CalendarDays, Car, FileCheck, Tag, TriangleAlert } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getSiteAbsences } from "@/entities/absence/server";
import { getSiteOffers } from "@/entities/catalog/server";
import { countSiteEnrollments } from "@/entities/dossier-queue/server";
import { getDashboard } from "@/entities/finance/server";
import { getSiteLessons } from "@/entities/planning/server";
import { getVehicles } from "@/entities/vehicle/server";
import { ApiError } from "@/shared/api";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { formatMoney, formatTime, lastMonths, todayRange } from "@/shared/lib";
import { Alert, ButtonLink, dashboardStyles as styles, EmptyState, LineChart, StatusBadge } from "@/shared/ui";

/** Encaissements des six derniers mois ; `null` si les finances sont indisponibles (le reste s'affiche). */
async function readFinances(siteId: string) {
  try {
    return await Promise.all(lastMonths(new Date(), 6).map(async month => ({ month, figures: await getDashboard(siteId, month.from, month.to) })));
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

/** Compteurs tirés des listes (décision 7) ; montants du tableau de bord du contrat. */
export async function ManagerHomePage() {
  const context = await getSessionContext();
  const { active } = await getActiveSite(context, "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const { from, to } = todayRange(1);
  const [toActivate, lessons, drafts, absences, vehicles, finances] = await Promise.all([
    countSiteEnrollments(active.id, { status: "SUBMITTED", fileStatus: "COMPLETE" }),
    getSiteLessons(active.id, { from, to }, 0, 5),
    getSiteOffers(active.id, "DRAFT", 0, 1),
    getSiteAbsences(active.id, "JUSTIFICATION_SUBMITTED", 0, 1),
    getVehicles(active.id, 0, 1),
    readFinances(active.id)
  ]);
  const current = finances?.at(-1)?.figures;

  return (
    <div className={styles.page}>
      <header className={styles.banner}>
        <h1>Bonjour {context.displayName} !</h1>
        <p>Gestion • {active.label}</p>
      </header>

      <ul className={styles.stats}>
        <li>
          <Banknote size={28} aria-hidden="true" focusable="false" />
          <div>
            <span>Encaissements du mois</span>
            <span className={styles.value}>{current ? formatMoney(current.netCollected.amount) : "Indisponible"}</span>
          </div>
        </li>
        <li className={styles.alert}>
          <TriangleAlert size={28} aria-hidden="true" focusable="false" />
          <div>
            <span>Impayés</span>
            <span className={styles.value}>{current ? formatMoney(current.overdueAmount.amount) : "Indisponible"}</span>
            <Link href="/gerant/finances">Voir les finances</Link>
          </div>
        </li>
        <li>
          <Car size={28} aria-hidden="true" focusable="false" />
          <Link href="/gerant/flotte">Véhicules du site : {vehicles.totalItems}</Link>
        </li>
        <li>
          <CalendarDays size={28} aria-hidden="true" focusable="false" />
          <Link href="/gerant/planning">Séances du jour : {lessons.totalItems}</Link>
        </li>
        <li>
          <FileCheck size={28} aria-hidden="true" focusable="false" />
          <Link href="/gerant/inscriptions">Inscriptions à activer : {toActivate}</Link>
        </li>
        <li>
          <Tag size={28} aria-hidden="true" focusable="false" />
          <Link href="/gerant/offres?status=DRAFT">Offres en brouillon : {drafts.totalItems}</Link>
        </li>
      </ul>
      <p>Justificatifs en attente du secrétariat : {absences.totalItems}</p>

      <div className={styles.two}>
        <section className={styles.panel} aria-labelledby="evolution">
          <h2 id="evolution">Évolution des encaissements</h2>
          {finances ? (
            <LineChart caption="Encaissements nets des six derniers mois, en FCFA" points={finances.map(({ month, figures }) => ({ label: month.label, value: figures.netCollected.amount, text: formatMoney(figures.netCollected.amount) }))} />
          ) : (
            <Alert variant="error">Les montants n’ont pas pu être chargés. Actualisez la page dans un instant.</Alert>
          )}
        </section>

        <section className={styles.panel} aria-labelledby="aujourdhui">
          <header className={styles.head}>
            <h2 id="aujourdhui">Planning des séances</h2>
            <Link href="/gerant/planning">Voir tout</Link>
          </header>
          {lessons.items.length === 0 ? (
            <EmptyState title="Aucune séance aujourd’hui" />
          ) : (
            <ul className={styles.rows}>
              {lessons.items.map(lesson => (
                <li key={lesson.id}>
                  <Link href={`/gerant/planning/${lesson.id}`}>
                    {formatTime(lesson.startsAt)} • {lesson.instructor.displayName} – {lesson.student.displayName}
                  </Link>
                  <StatusBadge status={lesson.status} />
                </li>
              ))}
            </ul>
          )}
          <ButtonLink href="/gerant/planning/nouvelle" variant="secondary">
            Planifier une séance
          </ButtonLink>
        </section>

        <section className={styles.panel} aria-labelledby="flotte">
          <h2 id="flotte">Flotte</h2>
          <div className={styles.picture}>
            <Image src="/images/showcase/car-3.jpg" alt="" fill sizes="(max-width: 48rem) 100vw, 24rem" />
          </div>
          <p>
            <Link href="/gerant/flotte">Gérer les véhicules</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
