import { BookOpenCheck, Building2, GraduationCap, MapPinned } from "lucide-react";
import { ButtonLink, PageBanner } from "@/shared/ui";
import styles from "./AboutPage.module.css";

const AUDIENCES = [
  { Icon: GraduationCap, title: "Pour les élèves", text: "Trouver une auto-école, comparer ses offres, s'inscrire, déposer ses pièces, payer par échéances et suivre ses séances, sans se déplacer pour chaque démarche." },
  { Icon: Building2, title: "Pour les auto-écoles", text: "Présenter l'établissement, publier ses offres, traiter les dossiers, planifier les séances de ses moniteurs et suivre ses encaissements." }
];

const POINTS = [
  { Icon: MapPinned, title: "Une recherche par la carte", text: "Les auto-écoles sont placées sur une carte : on les trouve par ville, par quartier ou autour de soi." },
  { Icon: BookOpenCheck, title: "Des offres claires", text: "Chaque offre indique le permis visé, le nombre d'heures, le prix et les conditions d'annulation avant de s'engager." }
];

/** À propos : ce qu'est la plateforme et à qui elle sert. Texte sans chiffre ni promesse non vérifiable. */
export function AboutPage() {
  return (
    <main className={styles.page}>
      <PageBanner title="À propos de Drissman" text="Une plateforme qui rapproche les futurs conducteurs et les auto-écoles du Cameroun." image="/images/showcase/formation-voitures.jpg" />
      <section className={styles.section} aria-labelledby="mission">
        <h2 id="mission">Notre mission</h2>
        <p>
          Passer son permis commence souvent par une question : quelle auto-école choisir ? Drissman réunit au même endroit les auto-écoles, leur présentation et leurs offres, pour choisir en connaissance de cause, puis gérer son inscription et sa formation en ligne.
        </p>
      </section>
      <section className={styles.section} aria-labelledby="pour-qui">
        <h2 id="pour-qui">À qui s’adresse la plateforme</h2>
        <ul className={styles.grid}>
          {AUDIENCES.map(({ Icon, title, text }) => (
            <li key={title}>
              <Icon size={30} aria-hidden="true" focusable="false" />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.section} aria-labelledby="fonctionnement">
        <h2 id="fonctionnement">Comment elle fonctionne</h2>
        <ul className={styles.grid}>
          {POINTS.map(({ Icon, title, text }) => (
            <li key={title}>
              <Icon size={30} aria-hidden="true" focusable="false" />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
        <p>Votre compte est géré par un service de connexion sécurisé : Drissman ne voit jamais votre mot de passe.</p>
      </section>
      <section className={styles.cta} aria-labelledby="commencer">
        <h2 id="commencer">Prêt à commencer ?</h2>
        <div className={styles.actions}>
          <ButtonLink href="/auto-ecoles" variant="primary">
            Trouver une auto-école
          </ButtonLink>
          <ButtonLink href="/contact" variant="tertiary">
            Nous contacter
          </ButtonLink>
        </div>
      </section>
    </main>
  );
}
