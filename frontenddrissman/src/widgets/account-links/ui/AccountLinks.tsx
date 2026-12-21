import { Bell, UserRound } from "lucide-react";
import Link from "next/link";
import styles from "./AccountLinks.module.css";

/** Cloche (avec le nombre de non lues) et lien vers le profil. */
export function AccountLinks({ userName, unread }: { userName: string; unread: number | null }) {
  const label = unread ? `Notifications, ${unread} non lue${unread > 1 ? "s" : ""}` : "Notifications";
  return (
    <div className={styles.links}>
      <Link href="/notifications" aria-label={label} className={styles.link}>
        <Bell size={20} aria-hidden="true" focusable="false" />
        {unread ? <span className={styles.count}>{unread > 99 ? "99+" : unread}</span> : null}
      </Link>
      <Link href="/profil" aria-label={`Mon profil : ${userName}`} className={styles.link}>
        <UserRound size={20} aria-hidden="true" focusable="false" />
        <span>{userName}</span>
      </Link>
    </div>
  );
}
