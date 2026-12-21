import Link from "next/link";
import { pageStyles as styles } from "@/shared/ui";
import { QUESTIONS } from "../model/questions";

export function FaqPage() {
  return (
    <main className={styles.page}>
      <h1>Questions fréquentes</h1>
      <div className={styles.list}>
        {QUESTIONS.map(item => (
          <details key={item.question} className={styles.panel}>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
      <p>
        Vous ne trouvez pas la réponse ? <Link href="/contact">Contactez-nous</Link>.
      </p>
    </main>
  );
}
