import { Clock, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { ContactForm } from "@/features/send-contact-message";
import { CONTACT } from "@/shared/config";
import { PageBanner } from "@/shared/ui";
import styles from "./ContactPage.module.css";

export function ContactPage() {
  return (
    <main className={styles.page}>
      <PageBanner title="Contactez-nous" text="Notre équipe est à votre écoute." image="/images/showcase/formation-voitures.jpg" />
      <div className={styles.columns}>
        <section className={styles.card} aria-labelledby="coordonnees">
          <h2 id="coordonnees">Nos coordonnées</h2>
          <ul>
            <li>
              <Phone size={20} aria-hidden="true" focusable="false" />
              <span>
                <a href={`tel:${CONTACT.phone.replaceAll(" ", "")}`}>{CONTACT.phone}</a>
              </span>
            </li>
            <li>
              <Clock size={20} aria-hidden="true" focusable="false" />
              <span>{CONTACT.hours}</span>
            </li>
            <li>
              <Mail size={20} aria-hidden="true" focusable="false" />
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            </li>
            <li>
              <MapPin size={20} aria-hidden="true" focusable="false" />
              <span>{CONTACT.address}</span>
            </li>
          </ul>
          <p>
            Consultez aussi les <Link href="/faq">questions fréquentes</Link>.
          </p>
        </section>
        <section className={styles.card} aria-labelledby="ecrire">
          <h2 id="ecrire">Nous écrire</h2>
          <ContactForm />
        </section>
      </div>
    </main>
  );
}
