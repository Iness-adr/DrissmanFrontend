"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./PublicHeader.module.css";

export function PublicNav() {
  const pathname = usePathname();
  const links = [
    { href: "/auto-ecoles", label: "Auto-écoles", active: pathname === "/auto-ecoles" || pathname.startsWith("/offres") || pathname === "/comparateur" || (pathname.startsWith("/sites/") && pathname !== "/sites") },
    { href: "/sites", label: "Rechercher", active: pathname === "/sites" },
    { href: "/a-propos", label: "À propos", active: pathname === "/a-propos" }
  ];
  return (
    <nav aria-label="Navigation principale" className={styles.nav}>
      {links.map(link => (
        <Link key={link.label} href={link.href} className={styles.link} aria-current={link.active ? "page" : undefined}>
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
