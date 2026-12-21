import Link from "next/link";
import styles from "./PublicFooter.module.css";

export function PublicFooter() {
  return (
    <footer className={styles.footer}>
      <nav aria-label="Aide">
        <Link href="/faq">Questions fréquentes</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/credits">Crédits photos</Link>
      </nav>
    </footer>
  );
}
