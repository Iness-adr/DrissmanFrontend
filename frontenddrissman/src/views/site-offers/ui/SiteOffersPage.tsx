import { ArrowLeft, CheckCircle2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getSiteOffers, OfferCard } from "@/entities/offer";
import { getSiteOr404 } from "@/entities/site";
import { CompareBar, CompareButton } from "@/features/compare-offers";
import { ButtonLink, EmptyState } from "@/shared/ui";
import styles from "./SiteOffersPage.module.css";

const REASONS = ["Auto-écoles vérifiées", "Prix transparents", "Suivi en temps réel", "Paiement sécurisé"];

/** Offres d'un site, par catégorie de permis (maquette 10, en bas à droite). */
export async function SiteOffersPage({ siteId, category }: { siteId: string; category: string | undefined }) {
  const site = await getSiteOr404(siteId);
  const offers = (await getSiteOffers(site.id, 0)).items;
  const codes = [...new Set(offers.map(offer => offer.licenceCategory))].sort((a, b) => (a === "B" ? -1 : b === "B" ? 1 : a.localeCompare(b)));
  const current = codes.find(code => code === category) ?? codes[0];

  return (
    <main className={styles.page}>
      <Link href={`/sites/${site.id}`} className={styles.back}>
        <ArrowLeft size={18} aria-hidden="true" focusable="false" />
        Retour à la fiche
      </Link>
      <div className={styles.hero}>
        <Image src="/images/showcase/wheel.jpg" alt="" fill priority sizes="100vw" />
        <div>
          <h1>Nos offres de conduite</h1>
          <p>Choisissez l’offre qui vous correspond</p>
        </div>
      </div>
      <p className={styles.school}>
        <strong>{site.name}</strong>
        <span>{[site.address.district, site.address.city].filter(Boolean).join(", ")}</span>
      </p>
      {current === undefined ? (
        <EmptyState title="Aucune offre publiée" description="Cette auto-école n’a pas encore publié d’offre pour ce site." />
      ) : (
        <>
          <nav aria-label="Catégorie de permis" className={styles.tabs}>
            {codes.map(code => (
              <Link key={code} href={`/sites/${site.id}/offres?permis=${code}`} scroll={false} aria-current={code === current ? "page" : undefined}>
                Permis {code}
              </Link>
            ))}
          </nav>
          <div className={styles.columns}>
            <ul className={styles.cards}>
              {offers
                .filter(offer => offer.licenceCategory === current)
                .map(offer => (
                  <li key={offer.id}>
                    <OfferCard offer={offer} action={<CompareButton offerId={offer.id} offerName={offer.name} />} />
                  </li>
                ))}
            </ul>
            <aside className={styles.why} aria-labelledby="pourquoi">
              <h2 id="pourquoi">Pourquoi choisir Drissman ?</h2>
              <ul>
                {REASONS.map(reason => (
                  <li key={reason}>
                    <CheckCircle2 size={18} aria-hidden="true" focusable="false" />
                    {reason}
                  </li>
                ))}
              </ul>
              <ButtonLink href="/faq" variant="tertiary">
                Découvrir la plateforme →
              </ButtonLink>
            </aside>
          </div>
        </>
      )}
      <CompareBar />
    </main>
  );
}
