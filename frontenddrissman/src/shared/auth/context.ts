// getMyContext – MON-001, SEC-001, GER-001, SADM-001 ; getSite – GER-001 ; listOrganizationSites – SG-002
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { ApiError, getMyContext, getSite, listOrganizationSites, type Role, type UserContext } from "@/shared/api";
import { ACTIVE_SITE_COOKIE, SESSION_COOKIE } from "@/shared/config";

export type SiteChoice = { id: string; label: string };

/** En-tête d'authentification pour les lectures faites par le serveur ; sans session : page de connexion. */
export async function getAuthHeaders(): Promise<{ Authorization: string }> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/login");
  return { Authorization: `Bearer ${token}` };
}

/** Contexte de l'utilisateur connecté, lu côté serveur (une fois par rendu). */
export const getSessionContext = cache(async (): Promise<UserContext> => {
  const headers = await getAuthHeaders();
  try {
    return (await getMyContext({ headers })).data;
  } catch (error) {
    if (error instanceof ApiError && error.kind === "unauthorized") redirect("/login?error=1");
    throw error;
  }
});

/** Rôles distincts, dans l'ordre du contexte. */
export function rolesOf(context: UserContext): Role[] {
  return [...new Set(context.assignments.map(assignment => assignment.role))];
}

/** Rôles autorisés par le contrat à lire le nom d'un site. */
const CAN_READ_SITES: readonly Role[] = ["SECRETAIRE", "GERANT", "SUPER_GERANT"];

/**
 * Sites de l'utilisateur pour un rôle. Le nom vient du backend quand le rôle permet de le lire ;
 * sinon (ou en cas d'échec) un libellé numéroté est affiché.
 */
export async function getSiteChoices(context: UserContext, role: Role): Promise<SiteChoice[]> {
  const assignments = context.assignments.filter(assignment => assignment.role === role);
  const headers = await getAuthHeaders();
  const named = new Map<string, string | undefined>();

  for (const { siteId } of assignments) if (siteId) named.set(siteId, undefined);

  if (CAN_READ_SITES.includes(role)) {
    const organizations = assignments.filter(a => !a.siteId && a.organizationId).map(a => a.organizationId as string);
    await Promise.all([
      ...[...named.keys()].map(async siteId => {
        const site = await getSite({ path: { siteId }, headers }).catch(() => undefined);
        named.set(siteId, site?.data.name);
      }),
      ...organizations.map(async organizationId => {
        const page = await listOrganizationSites({ path: { organizationId }, query: { size: 100 }, headers }).catch(() => undefined);
        for (const site of page?.data.items ?? []) named.set(site.id, site.name);
      })
    ]);
  }
  return [...named].map(([id, name], index) => ({ id, label: name ?? `Site ${index + 1}` }));
}

/** Site choisi dans le sélecteur (cookie), sinon le premier site du rôle. `undefined` : aucune affectation de site. */
export async function getActiveSite(context: UserContext, role: Role): Promise<{ active: SiteChoice | undefined; choices: SiteChoice[] }> {
  const choices = await getSiteChoices(context, role);
  const preferred = (await cookies()).get(ACTIVE_SITE_COOKIE)?.value;
  return { active: choices.find(site => site.id === preferred) ?? choices[0], choices };
}
