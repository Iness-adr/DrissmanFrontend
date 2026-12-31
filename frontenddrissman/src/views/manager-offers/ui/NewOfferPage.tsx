import Link from "next/link";
import { getBaseDocuments } from "@/entities/catalog/server";
import { CreateOffer } from "@/features/create-offer";
import { getActiveSite, getSessionContext } from "@/shared/auth";
import { EmptyState, dashboardStyles as styles } from "@/shared/ui";

export async function NewOfferPage() {
  const { active } = await getActiveSite(await getSessionContext(), "GERANT");
  if (!active) return <EmptyState title="Aucun site" description="Aucun site n’est rattaché à votre compte." />;
  const { current } = await getBaseDocuments();
  return (
    <div className={styles.page}>
      <p>
        <Link href="/gerant/offres">Retour aux offres</Link>
      </p>
      <h1>Nouvelle offre • {active.label}</h1>
      <CreateOffer siteId={active.id} baseDocuments={current} />
    </div>
  );
}
