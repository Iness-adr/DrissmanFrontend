import { Building2, GraduationCap, Trophy, Wallet } from "lucide-react";
import Link from "next/link";
import { getNetworkDashboard, getNetworkSites } from "@/entities/organization/server";
import { getSessionContext } from "@/shared/auth";
import { formatMoney, lastMonths } from "@/shared/lib";
import { dashboardStyles as styles, DonutChart, EmptyState } from "@/shared/ui";

export async function NetworkHomePage() {
  const context = await getSessionContext();
  const organizationId = context.assignments.find(item => item.role === "SUPER_GERANT")?.organizationId;
  if (!organizationId) return <EmptyState title="Aucune auto-école" description="Aucune auto-école n’est rattachée à votre compte." />;
  const month = lastMonths(new Date(), 1)[0]!;
  const [figures, sites] = await Promise.all([getNetworkDashboard(organizationId, month.from, month.to), getNetworkSites(organizationId)]);
  const rows = figures.sites.map(item => ({ ...item, site: sites.find(site => site.id === item.siteId) }));
  const cities = new Map<string, number>();
  for (const row of rows) {
    const city = row.site?.address.city ?? "Ville inconnue";
    cities.set(city, (cities.get(city) ?? 0) + row.activeEnrollments);
  }
  const stats = [
    [Building2, "Sites", sites.length.toLocaleString("fr-FR")],
    [GraduationCap, "Élèves actifs", figures.activeStudents.toLocaleString("fr-FR")],
    ...(figures.examPassRatePercent === undefined ? [] : [[Trophy, "Taux de réussite", `${Math.round(figures.examPassRatePercent)} %`] as const]),
    [Wallet, "Paiements reçus ce mois (net)", formatMoney(figures.netCollected.amount)]
  ] as const;

  return (
    <div className={styles.page}>
      <header className={styles.banner}>
        <h1>Bonjour {context.displayName} !</h1>
        <p>Vue d’ensemble du réseau.</p>
      </header>
      <ul className={styles.stats}>
        {stats.map(([Icon, label, value]) => (
          <li key={label}>
            <Icon size={28} aria-hidden="true" focusable="false" />
            <div>
              {label === "Sites" ? <Link href="/super-gerant/sites">{label}</Link> : <span>{label}</span>}
              <span className={styles.value}>{value}</span>
            </div>
          </li>
        ))}
      </ul>
      <div className={styles.two}>
        <section className={styles.panel} aria-labelledby="villes">
          <h2 id="villes">Répartition par ville</h2>
          <DonutChart slices={[...cities].map(([label, value]) => ({ label, value }))} />
        </section>
        <section className={styles.panel} aria-labelledby="actifs">
          <header className={styles.head}>
            <h2 id="actifs">Sites les plus actifs</h2>
            <Link href="/super-gerant/sites">Voir les sites</Link>
          </header>
          <ul className={styles.rows}>
            {[...rows]
              .sort((a, b) => b.activeEnrollments - a.activeEnrollments)
              .slice(0, 3)
              .map(row => (
                <li key={row.siteId}>
                  <Link href={`/super-gerant/sites/${row.siteId}`}>{row.site?.name ?? "Site"}</Link>
                  <strong>{row.activeEnrollments.toLocaleString("fr-FR")} élèves</strong>
                </li>
              ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
