"use client";

import { Bell, BookOpen, Building2, CalendarClock, CalendarDays, CalendarOff, Car, ClipboardList, CreditCard, FileCheck, LayoutDashboard, Percent, Scale, ShieldCheck, Star, Tag, UserRound, Users, Wallet, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./RoleNavigation.module.css";

export type NavigationLink = { href: string; label: string };

// Icône déduite du dernier segment de l'adresse ; l'accueil d'un espace prend celle du tableau de bord.
const ICONS: Record<string, LucideIcon> = {
  inscriptions: ClipboardList, planning: CalendarDays, paiements: CreditCard, theorie: BookOpen, dossiers: FileCheck, pieces: FileCheck,
  disponibilites: CalendarClock, absences: CalendarOff, finances: Wallet, flotte: Car, offres: Tag, personnel: Users, sites: Building2, site: Building2, quotas: Users,
  "auto-ecoles": Building2, roles: ShieldCheck, litiges: Scale, moderation: Star, commissions: Percent, profil: UserRound, notifications: Bell
};

const iconFor = (href: string): LucideIcon => ICONS[href.split("/")[2] ?? href.slice(1)] ?? LayoutDashboard;

/** Menu d'un espace. Les entrées sont déjà filtrées par rôle et par phase côté serveur. */
export function RoleNavigation({ label, links }: { label: string; links: NavigationLink[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label}>
      <ul className={styles.list}>
        {links.map(link => {
          const Icon = iconFor(link.href);
          return (
            <li key={link.href}>
              <Link href={link.href} className={styles.link} aria-current={pathname === link.href ? "page" : undefined}>
                <Icon size={18} aria-hidden="true" focusable="false" />
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
