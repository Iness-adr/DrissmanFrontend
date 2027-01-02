// listSiteLessons – GER-006 ; getLesson – GER-008. Planning du site, réservé au serveur.
import { getLesson, listSiteLessons, withEtag, type Lesson, type LessonStatus } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";
import { todayRange } from "@/shared/lib";

export type LessonFilters = { from: string; to: string; instructorId?: string | undefined; vehicleId?: string | undefined; status?: LessonStatus | undefined };

export async function getSiteLessons(siteId: string, { from, to, instructorId, vehicleId, status }: LessonFilters, page: number, size: number) {
  const query = { from, to, page, size, sort: "startsAt", ...(instructorId ? { instructorId } : {}), ...(vehicleId ? { vehicleId } : {}), ...(status ? { status } : {}) };
  return (await listSiteLessons({ path: { siteId }, query, headers: await getAuthHeaders() })).data;
}

/** Toutes les séances du site sur une période, page après page : sert aux totaux d'un véhicule. */
export async function getAllSiteLessons(siteId: string, filters: LessonFilters) {
  const items: Lesson[] = [];
  for (let page = 0; ; page++) {
    const result = await getSiteLessons(siteId, filters, page, 100);
    items.push(...result.items);
    if (result.items.length === 0 || items.length >= result.totalItems) return items;
  }
}

const PAST_DAYS = 30;

/** Occupation d'un véhicule : ses séances des 7 prochains jours et celles effectuées dans les 30 derniers. */
export async function getVehicleUse(siteId: string, vehicleId: string) {
  const { from, to } = todayRange(7);
  const now = Date.now();
  const past = { from: new Date(now - PAST_DAYS * 86_400_000).toISOString(), to: new Date(now).toISOString() };
  const [upcoming, done] = await Promise.all([getAllSiteLessons(siteId, { from, to, vehicleId }), getAllSiteLessons(siteId, { ...past, vehicleId, status: "COMPLETED" })]);
  return { upcoming, done };
}

/** Le créneau libéré par une absence peut encore être proposé à un autre élève. */
export const isUpcoming = (lesson: Lesson): boolean => Date.parse(lesson.startsAt) > Date.now();

/** L'ETag sert à `If-Match` (annulation, replanification). */
export async function getLessonWithEtag(lessonId: string) {
  return withEtag(getLesson({ path: { lessonId }, headers: await getAuthHeaders() }));
}
