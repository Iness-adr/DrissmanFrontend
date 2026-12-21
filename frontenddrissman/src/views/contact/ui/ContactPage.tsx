import Link from "next/link";
import { CONTACT } from "@/shared/config";
import { pageStyles as styles } from "@/shared/ui";

/** Page statique : pas de formulaire d'envoi (décision 4). */
export function ContactPage() {
  return (
    <main className={styles.page}>
      <h1>Contact</h1>
      <dl className={styles.panel}>
        <dt>E-mail</dt>
        <dd>
          <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
        </dd>
        <dt>Téléphone</dt>
        <dd>
          <a href={`tel:${CONTACT.phone.replaceAll(" ", "")}`}>{CONTACT.phone}</a>
        </dd>
        <dt>Adresse</dt>
        <dd>{CONTACT.address}</dd>
        <dt>Horaires</dt>
        <dd>{CONTACT.hours}</dd>
      </dl>
      <p>
        Consultez aussi les <Link href="/faq">questions fréquentes</Link>.
      </p>
    </main>
  );
}
