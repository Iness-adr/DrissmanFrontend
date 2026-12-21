import { Bell, Search, UserRound } from "lucide-react";
import Link from "next/link";
import { PublicNav } from "./PublicNav";
import styles from "./PublicHeader.module.css";

export type PublicHeaderProps = { signedIn: boolean; unread: number | null };

/** En-tête de la vitrine (maquette 05). */
export function PublicHeader({ signedIn = false, unread = null }: Partial<PublicHeaderProps>) {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand}>
        {/* Logotype en image : la règle de contraste du texte ne s'applique pas aux logos (WCAG 1.4.3). */}
        <svg viewBox="0 0 136 28" width="136" height="28" role="img" aria-label="DRISSMAN">
          <text x="0" y="22">
            DRISS<tspan className={styles.brandAccent}>MAN</tspan>
          </text>
        </svg>
      </Link>
      <PublicNav />
      <div className={styles.actions}>
        <Link href="/sites" className={styles.icon} aria-label="Rechercher une auto-école">
          <Search size={22} aria-hidden="true" focusable="false" />
        </Link>
        <Link href="/notifications" className={styles.icon} aria-label={unread ? `Notifications, ${unread} non lue${unread > 1 ? "s" : ""}` : "Notifications"}>
          <Bell size={22} aria-hidden="true" focusable="false" />
          {unread ? <span className={styles.dot} /> : null}
        </Link>
        <Link href={signedIn ? "/espace" : "/login"} className={styles.avatar} aria-label={signedIn ? "Mon espace" : "Se connecter"}>
          <UserRound size={22} aria-hidden="true" focusable="false" />
        </Link>
      </div>
    </header>
  );
}
