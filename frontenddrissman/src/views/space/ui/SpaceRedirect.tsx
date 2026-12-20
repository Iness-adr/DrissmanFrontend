import { redirect } from "next/navigation";
import { getSessionContext, rolesOf } from "@/shared/auth";
import { SPACES } from "@/shared/config";
import { EmptyState } from "@/shared/ui";

/** Après la connexion : envoie vers l'espace du premier rôle. */
export async function SpaceRedirect() {
  const [role] = rolesOf(await getSessionContext());
  if (role) redirect(SPACES[role].path);
  return (
    <main>
      <EmptyState
        title="Aucun espace disponible"
        description="Aucun rôle n’est encore attribué à votre compte."
        action={
          <form action="/logout" method="post">
            <button type="submit">Se déconnecter</button>
          </form>
        }
      />
    </main>
  );
}
