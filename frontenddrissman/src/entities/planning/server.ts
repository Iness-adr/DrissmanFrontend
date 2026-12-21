// listSiteLessons – GER-006 ; getLesson – GER-008. Planning du site, réservé au serveur.
import { getLesson, listSiteLessons, withEtag, type LessonStatus } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";

export type LessonFilters = { from: string; to: string; instructorId?: string | undefined; vehicleId?: string | undefined; status?: LessonStatus | undefined };

export async function getSiteLessons(siteId: string, { from, to, instructorId, vehicleId, status }: LessonFilters, page: number, size: number) {
  const query = { from, to, page, size, sort: "startsAt", ...(instructorId ? { instructorId } : {}), ...(vehicleId ? { vehicleId } : {}), ...(status ? { status } : {}) };
  return (await listSiteLessons({ path: { siteId }, query, headers: await getAuthHeaders() })).data;
}

/** L'ETag sert à `If-Match` (annulation, replanification). */
export async function getLessonWithEtag(lessonId: string) {
  return withEtag(getLesson({ path: { lessonId }, headers: await getAuthHeaders() }));
}
