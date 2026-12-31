import Link from "next/link";
import { getSiteOffers } from "@/entities/catalog/server";
import { getDashboard } from "@/entities/finance/server";
import { getManagedSiteOr404 } from "@/entities/organization/server";
import { ROLE_LABELS } from "@/entities/staff";
import { getAssignments } from "@/entities/staff/server";
import { getVehicles, getVehicleStates } from "@/entities/vehicle/server";
import { SaveSite } from "@/features/save-site";
import { formatMoney, lastMonths } from "@/shared/lib";
import { dashboardStyles as styles, EmptyState, StatusBadge } from "@/shared/ui";

const SIZE = 100;

/** Fiche détaillée d'un site pour le super-gérant : activité, équipe, véhicules, offres et informations modifiables (SG-002). */
export async function NetworkSitePage({ siteId }: { siteId: string }) {
  const { data: site, etag } = await getManagedSiteOr404(siteId);
  const month = lastMonths(new Date(), 1)[0]!;
  const [figures, staff, vehicles, offers] = await Promise.all([getDashboard(site.id, month.from, month.to), getAssignments(site.id, undefined, 0, SIZE), getVehicles(site.id, 0, SIZE), getSiteOffers(site.id, "PUBLISHED", 0, SIZE)]);
  const states = await getVehicleStates(vehicles.items);
  const team = staff.items.filter(item => !item.revokedAt);
  const stats = [
    ["Inscriptions actives", figures.activeEnrollments.toLocaleString("fr-FR")],
    ["Séances planifiées ce mois", figures.lessonsPlanned.toLocaleString("fr-FR")],
    ["Séances effectuées ce mois", figures.lessonsCompleted.toLocaleString("fr-FR")],
    ["Paiements reçus ce mois (net)", formatMoney(figures.netCollected.amount)]
  ] as const;
  return (
    <div className={styles.page}>
      <p>
        <Link href="/super-gerant/sites">Retour aux sites</Link>
      </p>
      <header className={styles.head}>
        <h1>{site.name}</h1>
        <StatusBadge status={site.status} />
      </header>
      <p>Permis proposés : {site.licenceCategories.join(", ")}</p>
      <ul className={styles.stats} aria-label="Activité du site">
        {stats.map(([label, value]) => (
          <li key={label}>
            <div>
              <span>{label}</span>
              <span className={styles.value}>{value}</span>
            </div>
          </li>
        ))}
      </ul>
      <div className={styles.two}>
        <section className={styles.panel} aria-labelledby="equipe">
          <header className={styles.head}>
            <h2 id="equipe">Équipe</h2>
            <Link href={`/super-gerant/personnel?site=${site.id}`}>Gérer les affectations</Link>
          </header>
          {team.length === 0 ? <EmptyState title="Aucune affectation" description="Personne n’est affecté à ce site." /> : null}
          <ul className={styles.rows}>
            {team.map(item => (
              <li key={item.id}>
                <strong>{item.user.displayName}</strong>
                <span>
                  {ROLE_LABELS[item.role] ?? item.role}
                  {item.licenceCategories?.length ? ` • permis ${item.licenceCategories.join(", ")}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.panel} aria-labelledby="vehicules">
          <header className={styles.head}>
            <h2 id="vehicules">Véhicules</h2>
            <Link href={`/super-gerant/flotte?site=${site.id}`}>Gérer les véhicules</Link>
          </header>
          {vehicles.items.length === 0 ? <EmptyState title="Aucun véhicule" description="Aucun véhicule n’est affecté à ce site." /> : null}
          <ul className={styles.rows}>
            {vehicles.items.map((vehicle, index) => (
              <li key={vehicle.id}>
                <span>
                  <Link href={`/super-gerant/flotte/${vehicle.id}`}>{vehicle.registration}</Link>
                  <br />
                  {[vehicle.brand, vehicle.model].filter(Boolean).join(" ")}
                </span>
                <span>{states[index] ?? "Disponibilité non chargée"}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.panel} aria-labelledby="offres">
          <h2 id="offres">Offres publiées</h2>
          {offers.items.length === 0 ? <EmptyState title="Aucune offre publiée" description="Le gérant du site publie les offres." /> : null}
          <ul className={styles.rows}>
            {offers.items.map(offer => (
              <li key={offer.id}>
                <span>
                  {offer.name} • permis {offer.licenceCategory}
                </span>
                <strong>{formatMoney(offer.totalPrice.amount)}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className={styles.panel} aria-labelledby="fiche">
        <h2 id="fiche">Informations du site</h2>
        <SaveSite site={site} etag={etag} canRename />
      </section>
    </div>
  );
}
