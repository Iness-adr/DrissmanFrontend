// listMyLessons – ELV-014 ; getLesson – ELV-014. Lectures réservées au serveur.
import { notFound } from "next/navigation";
import { z } from "zod";
import { ApiError, getLesson, listMyLessons } from "@/shared/api";
import { getAuthHeaders } from "@/shared/auth";
import { pastWindow, planningWindow } from "./model/labels";

/** Séances des `days` prochains jours. Fenêtre, tri et pagination sont faits par le serveur ; rien n'est filtré dans le navigateur. */
export async function getMyLessons(params: { days: number; page: number; size: number }) {
  const { days, ...paging } = params;
  return (await listMyLessons({ query: { ...planningWindow(Date.now(), days), ...paging, sort: "startsAt" }, headers: await getAuthHeaders() })).data;
}

/** Séances passées, la plus récente d'abord. */
export async function getMyPastLessons(page: number, size: number) {
  return (await listMyLessons({ query: { ...pastWindow(Date.now()), page, size, sort: "-startsAt" }, headers: await getAuthHeaders() })).data;
}

export async function getLessonOr404(lessonId: string) {
  if (!z.guid().safeParse(lessonId).success) notFound();
  try {
    return (await getLesson({ path: { lessonId }, headers: await getAuthHeaders() })).data;
  } catch (error) {
    if (error instanceof ApiError && (error.kind === "not-found" || error.kind === "invalid" || error.kind === "forbidden")) notFound();
    throw error;
  }
}

/** Séances du moniteur connecté entre deux instants (jour ou semaine). */
export async function getLessonsBetween(from: string, to: string, page: number, size: number) {
  return (await listMyLessons({ query: { from, to, page, size, sort: "startsAt" }, headers: await getAuthHeaders() })).data;
}
