import { Building2, ClipboardList, CreditCard, GraduationCap, Percent, Star } from "lucide-react";
import Link from "next/link";
import { getOrganizations } from "@/entities/organization/server";
import { getModerationQueue, getPlatformFigures } from "@/entities/platform/server";
import { formatDateTime, formatMoney, lastMonths } from "@/shared/lib";
import { ButtonLink, dashboardStyles as styles, EmptyState, pageStyles } from "@/shared/ui";

export async function AdminHomePage() {
  const month = lastMonths(new Date(), 1)[0]!;
  const [figures, pending, reviews] = await Promise.all([getPlatformFigures(month.from, month.to), getOrganizations("PENDING", 0, 3), getModerationQueue("REPORTED", 0, 1)]);
  const stats = [
    [ClipboardList, "Demandes d’intégration", pending.totalItems.toLocaleString("fr-FR")],
    [Building2, "Auto-écoles actives", figures.activeOrganizations.toLocaleString("fr-FR")],
    [Star, "Avis en attente", reviews.totalItems.toLocaleString("fr-FR")],
    [GraduationCap, "Inscriptions actives", figures.activeEnrollments.toLocaleString("fr-FR")],
    [CreditCard, "Volume encaissé ce mois", formatMoney(figures.transactionVolume.amount)],
    [Percent, "Commissions ce mois", formatMoney(figures.commissions.amount)]
  ] as const;

  return (
    <div className={styles.page}>
      <header className={styles.banner}>
        <h1>Bonjour Administrateur !</h1>
        <p>Supervision globale.</p>
      </header>
      <ul className={styles.stats}>
        {stats.map(([Icon, label, value]) => (
          <li key={label}>
            <Icon size={28} aria-hidden="true" focusable="false" />
            <div>
              <span>{label}</span>
              <span className={styles.value}>{value}</span>
            </div>
          </li>
        ))}
      </ul>
      <div className={styles.two}>
        <section className={styles.panel} aria-labelledby="demandes">
          <header className={styles.head}>
            <h2 id="demandes">Demandes récentes</h2>
            <Link href="/admin/auto-ecoles">Tout voir</Link>
          </header>
          {pending.items.length === 0 ? <EmptyState title="Aucune demande" description="Les demandes d’intégration apparaissent ici." /> : null}
          <ul className={styles.rows}>
            {pending.items.map(item => (
              <li key={item.id}>
                <strong>{item.tradeName ?? item.legalName}</strong>
                <span>{formatDateTime(item.createdAt)}</span>
                <Link href={`/admin/auto-ecoles/${item.id}`} aria-label={`Voir : ${item.tradeName ?? item.legalName}`}>
                  Voir
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.panel} aria-labelledby="actions">
          <h2 id="actions">Actions rapides</h2>
          <div className={pageStyles.list}>
            <ButtonLink href="/admin/commissions" variant="secondary">
              Gérer les commissions
            </ButtonLink>
            <ButtonLink href="/admin/moderation" variant="tertiary">
              Modérer les avis
            </ButtonLink>
          </div>
        </section>
      </div>
    </div>
  );
}
