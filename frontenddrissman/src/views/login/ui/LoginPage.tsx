import { getAuthSetup, safeNextPath } from "@/shared/auth";
import { Alert } from "@/shared/ui";
import styles from "./LoginPage.module.css";

/** Connexion déléguée au Kernel : ni formulaire ni mot de passe dans Drissman. */
export function LoginPage({ next, error }: { next?: string; error?: string }) {
  const available = getAuthSetup() !== null;
  return (
    <main className={styles.page}>
      <h1>Connexion</h1>
      {error ? <Alert variant="error">La connexion a échoué ou votre session a expiré. Recommencez.</Alert> : null}
      {available ? (
        <>
          <p>Vous serez redirigé vers le service de connexion, puis ramené ici.</p>
          {/* Lien simple : la route pose un cookie puis redirige, elle ne doit pas être préchargée. */}
          <a className={styles.action} href={`/login/start?${new URLSearchParams({ next: safeNextPath(next) })}`}>
            Se connecter
          </a>
        </>
      ) : (
        <Alert variant="info">La connexion n’est pas encore disponible.</Alert>
      )}
    </main>
  );
}
