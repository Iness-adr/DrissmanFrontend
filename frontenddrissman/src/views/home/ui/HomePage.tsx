import { ArrowRight, Bike, Car, ClipboardCheck, GraduationCap, Search, Truck, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { findSites, getLicenceCategories, SchoolCard } from "@/entities/site";
import { ButtonLink } from "@/shared/ui";
import { HeroCarousel } from "./HeroCarousel";
import styles from "./HomePage.module.css";

const STEPS: { Icon: LucideIcon; title: string; text: string }[] = [
  { Icon: Search, title: "Choisissez", text: "Parcourez les auto-écoles, lisez leur présentation et comparez leurs offres." },
  { Icon: ClipboardCheck, title: "Souscrivez en ligne", text: "Choisissez une offre, déposez vos pièces et payez vos échéances depuis votre espace." },
  { Icon: GraduationCap, title: "Apprenez", text: "Suivez votre dossier, vos séances et vos heures de conduite jusqu'au bout de la formation." }
];

const PERMIT_ICONS: Record<string, LucideIcon> = { A: Bike, B: Car, C: Truck, D: Truck };

/** Accueil : photos de formation, présentation de quelques auto-écoles, parcours et permis. La recherche se fait sur la carte. */
export async function HomePage() {
  const [{ page }, categories] = await Promise.all([findSites({ sort: "relevance", page: 0, size: 3 }), getLicenceCategories()]);
  return (
    <main>
      <HeroCarousel>
        <h1 className={styles.title}>Votre permis, sans détour.</h1>
        <p className={styles.lead}>Comparez les auto-écoles près de chez vous, choisissez une offre et suivez votre formation depuis votre téléphone.</p>
        <div className={styles.cta}>
          <ButtonLink href="/auto-ecoles" variant="primary">
            Trouver une auto-école
          </ButtonLink>
          <Link href="/sites" className={styles.ghost}>
            Voir la carte
            <ArrowRight size={16} aria-hidden="true" focusable="false" />
          </Link>
        </div>
      </HeroCarousel>

      <div className={styles.page}>
        {page.items.length > 0 ? (
          <section className={styles.section} aria-labelledby="ecoles">
            <div className={styles.head}>
              <h2 id="ecoles">Des auto-écoles à découvrir</h2>
              <Link href="/auto-ecoles" className={styles.more}>
                Voir toutes les auto-écoles
                <ArrowRight size={16} aria-hidden="true" focusable="false" />
              </Link>
            </div>
            <ul className={styles.cards}>
              {page.items.map(site => (
                <li key={site.id}>
                  <SchoolCard site={site} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className={styles.section} aria-labelledby="etapes">
          <h2 id="etapes">Comment ça marche</h2>
          <ol className={styles.steps}>
            {STEPS.map(({ Icon, title, text }, index) => (
              <li key={title}>
                <span className={styles.stepIcon}>
                  <Icon size={26} aria-hidden="true" focusable="false" />
                </span>
                <h3>
                  <span className={styles.stepNumber}>{index + 1}.</span> {title}
                </h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        {categories.length > 0 ? (
          <section className={styles.section} aria-labelledby="permis">
            <h2 id="permis">Un permis pour chaque route</h2>
            <ul className={styles.permits}>
              {categories.map(category => {
                const Icon = PERMIT_ICONS[category.code] ?? Car;
                return (
                  <li key={category.code}>
                    <Link href={`/auto-ecoles?permis=${category.code}`}>
                      <Icon size={30} aria-hidden="true" focusable="false" />
                      <strong>{category.label}</strong>
                      <span>Voir les auto-écoles</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <section className={styles.schools} aria-labelledby="pour-ecoles">
          <div>
            <h2 id="pour-ecoles">Vous dirigez une auto-école ?</h2>
            <p>Présentez votre établissement, publiez vos offres et gérez vos élèves, vos moniteurs et vos paiements au même endroit.</p>
          </div>
          <ButtonLink href="/inscription-auto-ecole" variant="primary">
            Inscrire mon auto-école
          </ButtonLink>
        </section>
      </div>
    </main>
  );
}
