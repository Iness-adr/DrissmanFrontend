import type { ReactNode } from "react";
import { countUnread } from "@/entities/notification/server";
import { getSessionContext, rolesOf } from "@/shared/auth";
import { SPACES } from "@/shared/config";
import { AccountLinks } from "@/widgets/account-links";
import { AppShell } from "@/widgets/app-shell";
import { RoleNavigation } from "@/widgets/role-navigation";

/** Profil et notifications : communs à tous les rôles, avec un retour vers chaque espace. */
export async function AccountLayout({ children }: { children: ReactNode }) {
  const context = await getSessionContext();
  const unread = await countUnread();
  const roles = rolesOf(context);
  const spaces = (roles.length > 0 ? roles : (["ELEVE"] as const)).map(role => ({ href: SPACES[role].path, label: `Espace ${SPACES[role].label}` }));
  return (
    <AppShell
      spaceLabel="Mon compte"
      accountLinks={<AccountLinks userName={context.displayName} unread={unread} />}
      navigation={<RoleNavigation label="Menu du compte" links={[{ href: "/profil", label: "Mon profil" }, { href: "/notifications", label: "Notifications" }, ...spaces]} />}
    >
      {children}
    </AppShell>
  );
}
