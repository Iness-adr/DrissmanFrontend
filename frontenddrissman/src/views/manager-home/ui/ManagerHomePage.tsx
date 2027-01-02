import { CalendarDays, CalendarOff, Car, FileCheck, Tag, TriangleAlert } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getInstructorAbsences } from "@/entities/absence/server";
import { getSiteOffers } from "@/entities/catalog/server";
import { countSiteEnrollments } from "@/entities/dossier-queue/server";
import { getDashboard, getSitePayments } from "@/entities/finance/server";
import { getSiteLessons } from "@/entities/planning/server";
import { getVehicles } from "@/entities/vehicle/server";
import { ApiError } from "@/shared/api";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { formatDate, formatMoney, formatTime, lastMonths, todayRange } from "@/shared/lib";
import { Alert, ButtonLink, dashboardStyles as styles, EmptyState, LineChart, StatusBadge } from "@/shared/ui";

/** Encaissements des six derniers mois et cinq derniers paiements ; `null` si les montants sont indisponibles (le reste s'affiche). */
async function readPayments(siteId: string) {
  try {
    const [months, latest] = await Promise.all([Promise.all(lastMonths(new Date(), 6).map(async month => ({ month, figures: await getDashboard(siteId, month.from, month.to) }))), getSitePayments(siteId, 0, 5)]);
    return { months, latest: latest.items };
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
  const [toValidate, lessons, drafts, requests, vehicles, payments] = await Promise.all([
    countSiteEnrollments(active.id, { status: "SUBMITTED", fileStatus: "COMPLETE" }),
    getSiteLessons(active.id, { from, to }, 0, 5),
    getSiteOffers(active.id, "DRAFT", 0, 1),
    getInstructorAbsences(active.id, { status: "PENDING" }, 0, 1),
    getVehicles(active.id, 0, 1),
    readPayments(active.id)
  ]);
  const current = payments?.months.at(-1)?.figures;

  return (
    <div className={styles.page}>
      <header className={styles.banner}>
        <h1>Bonjour {context.displayName} !</h1>
        <p>Gestion • {active.label}</p>
      </header>

      <ul className={styles.stats}>
        <li className={styles.alert}>
          <TriangleAlert size={28} aria-hidden="true" focusable="false" />
          <div>
            <span>Élèves non soldés</span>
            <span className={styles.value}>{current?.unsettledStudents ?? "Indisponible"}</span>
            <Link href="/gerant/finances">Voir le suivi des paiements</Link>
          </div>
        </li>
        <li>
          <Car size={28} aria-hidden="true" focusable="false" />
          <Link href="/gerant/flotte">Véhicules du site : {vehicles.totalItems}</Link>
        </li>
        <li>
          <CalendarDays size={28} aria-hidden="true" focusable="false" />
          <Link href="/gerant/planning">Planning du site : {lessons.totalItems} séance{lessons.totalItems > 1 ? "s" : ""} aujourd’hui</Link>
        </li>
        <li>
          <FileCheck size={28} aria-hidden="true" focusable="false" />
          <Link href="/gerant/inscriptions">Inscriptions à valider : {toValidate}</Link>
        </li>
        <li>
          <Tag size={28} aria-hidden="true" focusable="false" />
          <Link href="/gerant/offres?status=DRAFT">Offres en brouillon : {drafts.totalItems}</Link>
        </li>
        <li>
          <CalendarOff size={28} aria-hidden="true" focusable="false" />
          <Link href="/gerant/absences">Demandes d’absence à décider : {requests.totalItems}</Link>
        </li>
      </ul>

      <div className={styles.two}>
        <section className={styles.panel} aria-labelledby="evolution">
          <h2 id="evolution">Évolution des encaissements</h2>
          {payments ? (
            <>
              <LineChart caption="Encaissements nets des six derniers mois, en FCFA" points={payments.months.map(({ month, figures }) => ({ label: month.label, value: figures.netCollected.amount, text: formatMoney(figures.netCollected.amount) }))} />
              <h3 className={styles.subtitle}>Derniers paiements</h3>
              <ul className={styles.rows}>
                {payments.latest.map(payment => (
                  <li key={payment.id}>
                    <span>
                      {formatDate(payment.createdAt)} • {payment.student?.displayName ?? "Élève"}
                    </span>
                    <span>
                      <strong>{formatMoney(payment.amount.amount)}</strong> <StatusBadge status={payment.status} />
                    </span>
                  </li>
                ))}
              </ul>
              {payments.latest.length === 0 ? <p>Aucun paiement pour le moment.</p> : null}
            </>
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
            <Link href="/gerant/flotte">Voir les véhicules</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
