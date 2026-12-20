import { redirect } from "next/navigation";
import { getSessionContext, rolesOf } from "@/shared/auth";
import { SPACES } from "@/shared/config";

/** Après la connexion : envoie vers l'espace du premier rôle. */
export async function SpaceRedirect(): Promise<never> {
  const [role] = rolesOf(await getSessionContext());
  // Sans affectation, l'utilisateur est un élève : son espace s'ouvre sur ses propres dossiers.
  redirect(SPACES[role ?? "ELEVE"].path);
}
