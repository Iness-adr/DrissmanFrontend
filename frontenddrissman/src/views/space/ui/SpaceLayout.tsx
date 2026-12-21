import Link from "next/link";
import type { ReactNode } from "react";
import { countUnread } from "@/entities/notification/server";
import type { Role } from "@/shared/api";
import { getActiveSite, getSessionContext, rolesOf } from "@/shared/auth";
import { menuFor, SPACES } from "@/shared/config";
import { EmptyState } from "@/shared/ui";
import { AccountLinks } from "@/widgets/account-links";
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

  const { active: activeSite, choices: sites } = allowed ? await getActiveSite(context, role) : { active: undefined, choices: [] };

  const unread = await countUnread();

  const links = allowed
    ? [{ href: space.path, label: "Tableau de bord" }, ...menuFor(role).map(item => ({ href: `${space.path}/${item.slug}`, label: item.label }))]
    : [];
  const otherSpaces = roles.filter(other => other !== role);

  return (
    <AppShell
      accountLinks={<AccountLinks userName={context.displayName} unread={unread} />}
      spaceLabel={space.label}
      // Le super-gérant pilote tout le réseau : un « site actif » n'aurait aucun effet.
      siteSwitcher={activeSite && role !== "SUPER_GERANT" ? <SiteSwitcher sites={sites} activeId={activeSite.id} /> : undefined}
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
