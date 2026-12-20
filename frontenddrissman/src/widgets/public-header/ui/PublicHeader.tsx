import Link from "next/link";
import styles from "./PublicHeader.module.css";

/** En-tête de la vitrine. */
export function PublicHeader() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand}>
        DRISSMAN
      </Link>
      <Link href="/login" className={styles.login}>
        Se connecter
      </Link>
    </header>
  );
}
