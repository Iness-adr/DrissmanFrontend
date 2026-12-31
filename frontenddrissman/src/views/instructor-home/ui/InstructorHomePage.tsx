import { CalendarDays, CalendarRange, Users } from "lucide-react";
import Link from "next/link";
import { getLessonsBetween } from "@/entities/lesson/server";
import { formatAddress, getSiteOrNull } from "@/entities/site";
import { getMyStudents } from "@/entities/staff/server";
import { getSessionContext } from "@/shared/auth";
import { todayRange } from "@/shared/lib";
import { dashboardStyles as styles, EmptyState } from "@/shared/ui";
import { InstructorLessons } from "@/widgets/instructor-lessons";

export async function InstructorHomePage() {
  const context = await getSessionContext();
  const today = todayRange(1);
  const week = todayRange(7);
  const posts = context.assignments.filter(item => item.role === "MONITEUR");
  // Le nom du site vient de sa fiche publique : `getSite` n'est pas ouvert au moniteur.
  const [day, next, students, sites] = await Promise.all([
    getLessonsBetween(today.from, today.to, 0, 20),
    getLessonsBetween(week.from, week.to, 0, 1),
    getMyStudents(0, 1),
    Promise.all(posts.map(item => (item.siteId ? getSiteOrNull(item.siteId) : null)))
  ]);

  return (
    <div className={styles.page}>
      <header className={styles.banner}>
        <h1>Bonjour {context.displayName} !</h1>
        <p>Voici votre planning.</p>
      </header>
      <ul className={styles.stats}>
        <li>
          <CalendarDays size={28} aria-hidden="true" focusable="false" />
          <div>
            <span>Séances du jour</span>
            <span className={styles.value}>{day.totalItems}</span>
          </div>
        </li>
        <li>
          <CalendarRange size={28} aria-hidden="true" focusable="false" />
          <div>
            <span>Séances sur 7 jours</span>
            <span className={styles.value}>{next.totalItems}</span>
          </div>
        </li>
        <li>
          <Users size={28} aria-hidden="true" focusable="false" />
          <div>
            <Link href="/moniteur/quotas">Mes élèves</Link>
            <span className={styles.value}>{students.totalItems}</span>
          </div>
        </li>
      </ul>
      <section className={styles.panel} aria-labelledby="jour">
        <header className={styles.head}>
          <h2 id="jour">Aujourd’hui</h2>
          <Link href="/moniteur/planning">Voir la semaine</Link>
        </header>
        {day.items.length > 0 ? <InstructorLessons lessons={day.items} /> : <EmptyState title="Aucune séance aujourd’hui" description="Le gérant de votre site planifie les séances." />}
      </section>
      <section className={styles.panel} aria-labelledby="affectation">
        <h2 id="affectation">Mon affectation</h2>
        {posts.length === 0 ? <EmptyState title="Aucune affectation" description="Le super-gérant de votre auto-école décide des affectations." /> : null}
        <ul className={styles.rows}>
          {posts.map((item, index) => {
            const site = sites[index];
            return (
              <li key={item.siteId ?? index}>
                <span>
                  <strong>{site?.name ?? "Site non chargé"}</strong>
                  <br />
                  {site ? `${formatAddress(site.address)} • ${site.phone}` : null}
                </span>
                <span>Permis enseignés : {item.licenceCategories?.join(", ") || "non précisés"}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
