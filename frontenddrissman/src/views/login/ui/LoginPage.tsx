import { getAuthSetup, safeNextPath } from "@/shared/auth";
import { Alert } from "@/shared/ui";
import styles from "./LoginPage.module.css";

/** Connexion déléguée au Kernel : ni formulaire ni mot de passe dans Drissman. Disposition : maquette 09. */
export function LoginPage({ next, error }: { next?: string; error?: string }) {
  const available = getAuthSetup() !== null;
  const start = `/login/start?${new URLSearchParams({ next: safeNextPath(next) })}`;
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <section className={styles.welcome}>
          <p className={styles.brand}>
            DRISS<span>MAN</span>
          </p>
          <p className={styles.title}>Bienvenue sur DRISSMAN</p>
          <p>Votre permis, notre priorité.</p>
        </section>
        <section className={styles.form}>
          <h1>Connexion</h1>
          {error ? <Alert variant="error">La connexion a échoué ou votre session a expiré. Recommencez.</Alert> : null}
          {available ? (
            <>
              <p>Vous serez redirigé vers le service de connexion, puis ramené ici.</p>
              {/* Liens simples : la route pose un cookie puis redirige, elle ne doit pas être préchargée. */}
              <a className={styles.action} href={start}>
                Se connecter
              </a>
              <p>
                Vous n’avez pas de compte ? <a href={start}>Créer un compte</a>
              </p>
              <p className={styles.note}>Mot de passe oublié : la récupération se fait sur le service de connexion.</p>
            </>
          ) : (
            <Alert variant="info">La connexion n’est pas encore disponible.</Alert>
          )}
        </section>
      </div>
    </main>
  );
}
