import Link from "next/link";
import styles from "./PublicFooter.module.css";

const COLUMNS = [
  {
    title: "La plateforme",
    links: [
      { href: "/auto-ecoles", label: "Les auto-écoles" },
      { href: "/sites", label: "Rechercher sur la carte" },
      { href: "/comparateur", label: "Comparer des offres" },
      { href: "/a-propos", label: "À propos" }
    ]
  },
  {
    title: "Pour les auto-écoles",
    links: [
      { href: "/inscription-auto-ecole", label: "Inscrire mon auto-école" },
      { href: "/login", label: "Se connecter" }
    ]
  },
  {
    title: "Aide",
    links: [
      { href: "/faq", label: "Questions fréquentes" },
      { href: "/contact", label: "Nous contacter" },
      { href: "/credits", label: "Crédits photos" }
    ]
  }
];

export function PublicFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.about}>
          <svg viewBox="0 0 136 28" width="136" height="28" role="img" aria-label="DRISSMAN">
            <text x="0" y="22">
              DRISS<tspan className={styles.accent}>MAN</tspan>
            </text>
          </svg>
          <p>La plateforme des auto-écoles du Cameroun : trouvez votre auto-école, souscrivez une offre et suivez votre formation au permis.</p>
        </div>
        {COLUMNS.map(column => (
          <nav key={column.title} aria-label={column.title} className={styles.column}>
            <h2>{column.title}</h2>
            <ul>
              {column.links.map(link => (
                <li key={link.href + link.label}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className={styles.bottom}>
        <p>© {new Date().getFullYear()} Drissman. Tous droits réservés.</p>
        <p>Conçu pour les élèves et les auto-écoles du Cameroun.</p>
      </div>
    </footer>
  );
}
