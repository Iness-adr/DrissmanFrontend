"use client";

import { CircleHelp, LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { cx, useHydrated } from "@/shared/lib";
import styles from "./AppShell.module.css";

export type AppShellProps = {
  /** Cloche et lien de profil (en-tête). */
  accountLinks: ReactNode;
  spaceLabel: string;
  navigation: ReactNode;
  siteSwitcher?: ReactNode;
  children: ReactNode;
};

/** Coque des espaces connectés : sidebar bleu nuit (repliée sur mobile), en-tête et contenu. */
export function AppShell({ accountLinks, spaceLabel, navigation, siteSwitcher, children }: AppShellProps) {
  const pathname = usePathname();
  const hydrated = useHydrated();
  // Le menu mobile se ferme de lui-même dès que l'adresse change.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt === pathname;

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brandRow}>
          <Link href="/" className={styles.brand}>
            DRISS<span className={styles.accent}>MAN</span>
          </Link>
          <button type="button" className={styles.toggle} disabled={!hydrated} aria-expanded={open} aria-controls="space-menu" onClick={() => setOpenedAt(open ? null : pathname)}>
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            <span className="sr-only">Menu</span>
          </button>
        </div>
        <div id="space-menu" className={cx(styles.menu, open && styles.menuOpen)}>
          <p className={styles.space}>{spaceLabel}</p>
          {navigation}
          <nav aria-label="Assistance">
            <Link href="/faq" className={styles.help}>
              <CircleHelp size={18} aria-hidden="true" focusable="false" />
              Aide / FAQ
            </Link>
          </nav>
          <form action="/logout" method="post" className={styles.logoutForm}>
            <button type="submit" className={styles.logout}>
              <LogOut size={18} aria-hidden="true" />
              Se déconnecter
            </button>
          </form>
        </div>
      </aside>
      <div className={styles.body}>
        <header className={styles.header}>
          {siteSwitcher ?? <span />}
          <div className={styles.user}>{accountLinks}</div>
        </header>
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
