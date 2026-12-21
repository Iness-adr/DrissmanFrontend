import { CalendarDays, CalendarRange, Users } from "lucide-react";
import Link from "next/link";
import { getLessonsBetween } from "@/entities/lesson/server";
import { getSessionContext } from "@/shared/auth";
import { todayRange } from "@/shared/lib";
import { dashboardStyles as styles, EmptyState } from "@/shared/ui";
import { InstructorLessons } from "@/widgets/instructor-lessons";

export async function InstructorHomePage() {
  const context = await getSessionContext();
  const today = todayRange(1);
  const week = todayRange(7);
  const [day, next] = await Promise.all([getLessonsBetween(today.from, today.to, 0, 20), getLessonsBetween(week.from, week.to, 0, 100)]);
  const students = new Set(next.items.map(lesson => lesson.student.id)).size;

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
            <span>Élèves à encadrer</span>
            <span className={styles.value}>{students}</span>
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
    </div>
  );
}
