"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./RoleNavigation.module.css";

export type NavigationLink = { href: string; label: string };

/** Menu d'un espace. Les entrées sont déjà filtrées par rôle et par phase côté serveur. */
export function RoleNavigation({ label, links }: { label: string; links: NavigationLink[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label}>
      <ul className={styles.list}>
        {links.map(link => (
          <li key={link.href}>
            <Link href={link.href} className={styles.link} aria-current={pathname === link.href ? "page" : undefined}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
