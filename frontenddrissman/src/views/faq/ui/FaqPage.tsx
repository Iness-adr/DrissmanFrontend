import Link from "next/link";
import { PageBanner } from "@/shared/ui";
import { QUESTIONS, THEMES } from "../model/questions";
import styles from "./FaqPage.module.css";

export function FaqPage({ theme }: { theme?: string | undefined }) {
  const current = THEMES.find(item => item.id === theme)?.id ?? "general";
  return (
    <main className={styles.page}>
      <PageBanner title="Questions fréquentes" text="Trouvez rapidement des réponses à vos questions." image="/images/showcase/formation-double-commande.jpg" />
      <div className={styles.columns}>
        <nav aria-label="Thèmes" className={styles.themes}>
          <ul>
            {THEMES.map(item => (
              <li key={item.id}>
                <Link href={`/faq?theme=${item.id}`} aria-current={item.id === current ? "page" : undefined}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.questions}>
          {QUESTIONS.filter(item => item.theme === current).map(item => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
          <p>
            Vous ne trouvez pas la réponse ? <Link href="/contact">Contactez-nous</Link>.
          </p>
        </div>
      </div>
    </main>
  );
}
