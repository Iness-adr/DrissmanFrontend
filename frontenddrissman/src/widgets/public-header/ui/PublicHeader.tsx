import Link from "next/link";
import { ButtonLink } from "@/shared/ui";
import { PublicNav } from "./PublicNav";
import styles from "./PublicHeader.module.css";

export type PublicHeaderProps = { signedIn: boolean };

/** En-tête de la vitrine : navigation, puis « Se connecter » et « S'inscrire » (ou « Mon espace »). */
export function PublicHeader({ signedIn = false }: Partial<PublicHeaderProps>) {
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
        {signedIn ? (
          <ButtonLink href="/espace" variant="primary">
            Mon espace
          </ButtonLink>
        ) : (
          <>
            <ButtonLink href="/login" variant="tertiary">
              Se connecter
            </ButtonLink>
            {/* La création du compte est faite par le service de connexion (Kernel) : même porte d'entrée. */}
            <ButtonLink href="/login" variant="primary">
              S’inscrire
            </ButtonLink>
          </>
        )}
      </div>
    </header>
  );
}
