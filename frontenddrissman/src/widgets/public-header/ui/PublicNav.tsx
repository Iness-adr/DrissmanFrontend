"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./PublicHeader.module.css";

export function PublicNav() {
  const pathname = usePathname();
  const links = [
    { href: "/sites", label: "Rechercher", active: pathname === "/sites" },
    { href: "/", label: "Auto-écoles", active: pathname === "/" || pathname.startsWith("/sites/") },
    { href: "/?onglet=offres", label: "Offres", active: pathname.startsWith("/offres") || pathname === "/comparateur" }
  ];
  return (
    <nav aria-label="Navigation principale" className={styles.nav}>
      {links.map(link => (
        <Link key={link.label} href={link.href} className={styles.link} aria-current={link.active ? "page" : undefined}>
          {link.label}
        </Link>
      ))}
      {/* La clé referme le menu après une navigation. */}
      <details key={pathname} className={styles.menu}>
        <summary className={styles.link}>
          Pour les auto-écoles
          <ChevronDown size={16} aria-hidden="true" focusable="false" />
        </summary>
        <ul>
          <li>
            <Link href="/inscription-auto-ecole">Inscrire mon auto-école</Link>
          </li>
          <li>
            <Link href="/contact">Nous contacter</Link>
          </li>
          <li>
            <Link href="/login">Se connecter</Link>
          </li>
        </ul>
      </details>
    </nav>
  );
}
