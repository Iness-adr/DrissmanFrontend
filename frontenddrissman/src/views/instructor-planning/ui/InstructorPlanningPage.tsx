import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { getLessonsBetween } from "@/entities/lesson/server";
import { todayRange } from "@/shared/lib";
import { dashboardStyles as styles, EmptyState } from "@/shared/ui";
import { InstructorLessons } from "@/widgets/instructor-lessons";
import { weekOf } from "../model/week";
import local from "./InstructorPlanningPage.module.css";

const format = (day: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
const href = (day: string) => `/moniteur/planning?jour=${day}`;

/** Planning à la semaine (maquette 03) : le jour choisi est lu par le serveur. */
export async function InstructorPlanningPage({ selected }: { selected?: string | undefined }) {
  const week = weekOf(selected, todayRange(1).date);
  const range = todayRange(1, week.day);
  const lessons = await getLessonsBetween(range.from, range.to, 0, 20);

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <h1>Mon planning</h1>
        <p>
          Semaine du {format(week.days[0]!, { day: "numeric" })} au {format(week.days[6]!, { day: "numeric", month: "long", year: "numeric" })}
        </p>
      </header>
      <nav aria-label="Jours de la semaine" className={local.week}>
        <Link href={href(week.previous)} aria-label="Semaine précédente" className={local.arrow}>
          <ChevronLeft size={20} aria-hidden="true" focusable="false" />
        </Link>
        <ul>
          {week.days.map(day => (
            <li key={day}>
              <Link href={href(day)} aria-current={day === week.day ? "date" : undefined} aria-label={`${format(day, { weekday: "short" })} ${format(day, { day: "2-digit" })}, ${format(day, { weekday: "long", day: "numeric", month: "long" })}`}>
                <span>{format(day, { weekday: "short" })}</span>
                <strong>{format(day, { day: "2-digit" })}</strong>
              </Link>
            </li>
          ))}
        </ul>
        <Link href={href(week.next)} aria-label="Semaine suivante" className={local.arrow}>
          <ChevronRight size={20} aria-hidden="true" focusable="false" />
        </Link>
      </nav>
      <section className={styles.panel} aria-labelledby="seances">
        <h2 id="seances">Séances du {format(week.day, { weekday: "long", day: "numeric", month: "long" })}</h2>
        {lessons.items.length > 0 ? <InstructorLessons lessons={lessons.items} /> : <EmptyState title="Aucune séance" description="Aucune séance ce jour-là." />}
      </section>
    </div>
  );
}
