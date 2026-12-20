import { cookies } from "next/headers";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Role } from "@/shared/api";
import { getSessionContext, getSiteChoices, rolesOf } from "@/shared/auth";
import { ACTIVE_SITE_COOKIE, menuFor, SPACES } from "@/shared/config";
import { EmptyState } from "@/shared/ui";
import { AppShell } from "@/widgets/app-shell";
import { RoleNavigation } from "@/widgets/role-navigation";
import { SiteSwitcher } from "@/widgets/site-switcher";

/**
 * Layout d'un espace : lit le contexte, adapte le menu. Le refus d'accès est un affichage ; le
 * contrôle réel des droits est fait par le backend.
 */
export async function SpaceLayout({ role, children }: { role: Role; children: ReactNode }) {
  const context = await getSessionContext();
  const roles = rolesOf(context);
  const space = SPACES[role];
  // L'élève n'a pas d'affectation : il est autorisé parce que son dossier lui appartient (contrat).
  const allowed = role === "ELEVE" || roles.includes(role);

  const sites = allowed ? await getSiteChoices(context, role) : [];
  const preferred = (await cookies()).get(ACTIVE_SITE_COOKIE)?.value;
  const activeSite = sites.find(site => site.id === preferred) ?? sites[0];

  const links = allowed
    ? [{ href: space.path, label: "Accueil" }, ...menuFor(role).map(item => ({ href: `${space.path}/${item.slug}`, label: item.label }))]
    : [];
  const otherSpaces = [...roles, ...(roles.includes("ELEVE") ? [] : (["ELEVE"] as const))].filter(other => other !== role);

  return (
    <AppShell
      userName={context.displayName}
      spaceLabel={space.label}
      siteSwitcher={activeSite ? <SiteSwitcher sites={sites} activeId={activeSite.id} /> : undefined}
      navigation={
        <>
          <RoleNavigation label={`Menu ${space.label}`} links={links} />
          {otherSpaces.length > 0 ? (
            <RoleNavigation label="Autres espaces" links={otherSpaces.map(other => ({ href: SPACES[other].path, label: `Espace ${SPACES[other].label}` }))} />
          ) : null}
        </>
      }
    >
      {allowed ? (
        children
      ) : (
        <EmptyState title="Accès refusé" description="Votre compte n’a pas ce rôle." action={<Link href="/espace">Aller à mon espace</Link>} />
      )}
    </AppShell>
  );
}
