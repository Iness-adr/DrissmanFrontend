import { Award, BadgeCheck, Bike, Car, CheckCircle2, MapPin, ShieldCheck, Star, Truck, UserRound, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getSiteOffers, OfferCard } from "@/entities/offer";
import { formatAddress, formatCount, formatRating, getAgencies, getSiteOr404, getSiteReviews, SCHEMA_DAYS, weekHours } from "@/entities/site";
import { CompareBar, CompareButton } from "@/features/compare-offers";
import type { PublicOffer, PublicSite, PublicSiteSummary } from "@/shared/api";
import { getSiteUrl } from "@/shared/config";
import { formatDate, formatMoney } from "@/shared/lib";
import { ButtonLink, EmptyState, JsonLd } from "@/shared/ui";
import { SitesMap } from "@/widgets/sites-map";
import { TABS, type SiteTab } from "../model";
import styles from "./SiteDetailPage.module.css";

const ICONS = { A: Bike, B: Car, C: Truck, D: Truck };
const local = (url: string | undefined) => (url?.startsWith("/") ? url : undefined);

function Hero({ site }: { site: PublicSite }) {
  const [main, ...others] = (site.photos ?? []).filter(local);
  return (
    <div className={styles.hero}>
      <div className={styles.mosaic}>
        <div className={styles.main}>{main ? <Image src={main} alt="" fill priority sizes="(max-width: 60rem) 100vw, 40rem" /> : null}</div>
        {others.slice(0, 4).map(photo => (
          <div key={photo} className={styles.thumb}>
            <Image src={photo} alt="" fill sizes="(max-width: 60rem) 25vw, 20rem" />
          </div>
        ))}
      </div>
      <div className={styles.identity}>
        <span className={styles.logo} aria-hidden="true">
          <Car size={30} />
        </span>
        <div className={styles.title}>
          <h1>
            {site.name}
            {site.verified ? (
              <span className={styles.verified}>
                <BadgeCheck size={16} aria-hidden="true" focusable="false" />
                Vérifiée
              </span>
            ) : null}
          </h1>
          {site.averageRating !== undefined ? (
            <p className={styles.line}>
              <Star size={18} className={styles.star} aria-hidden="true" focusable="false" />
              <strong>{formatRating(site.averageRating)}</strong>
              <span>({formatCount(site.reviewCount ?? 0)} avis)</span>
            </p>
          ) : null}
          <p className={styles.line}>
            <MapPin size={16} aria-hidden="true" focusable="false" />
            {[site.address.district, site.address.city].filter(Boolean).join(", ")}
          </p>
        </div>
        <div className={styles.actions}>
          <ButtonLink href={`/sites/${site.id}/offres`} variant="tertiary">
            Voir les offres
          </ButtonLink>
          <ButtonLink href={`/sites/${site.id}/offres`} variant="primary">
            Souscrire à une offre
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

function Categories({ offers, siteId }: { offers: PublicOffer[]; siteId: string }) {
  if (offers.length === 0) return <EmptyState title="Aucune offre publiée" description="Cette auto-école n’a pas encore publié d’offre pour ce site." />;
  const codes = [...new Set(offers.map(offer => offer.licenceCategory))].sort((a, b) => (a === "B" ? -1 : b === "B" ? 1 : a.localeCompare(b)));
  return (
    <ul className={styles.categories}>
      {codes.map(code => {
        const Icon = ICONS[code];
        const price = Math.min(...offers.filter(offer => offer.licenceCategory === code).map(offer => offer.totalPrice.amount));
        return (
          <li key={code}>
            <Icon size={28} aria-hidden="true" focusable="false" />
            <strong>Permis {code}</strong>
            <span className={styles.price}>{formatMoney(price)}</span>
            <Link href={`/sites/${siteId}/offres?permis=${code}`} aria-label={`Voir l’offre permis ${code}`}>
              Voir l’offre →
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Agencies({ agencies }: { agencies: PublicSiteSummary[] }) {
  const points = agencies.flatMap(agency => (agency.location ? [{ id: agency.id, name: agency.name, ...agency.location }] : []));
  return (
    <section className={styles.panel} aria-labelledby="agences">
      <h2 id="agences">Nos agences</h2>
      <div className={styles.miniMap}>
        <SitesMap points={points} showCard={false} label="Carte des agences" />
      </div>
      <ul className={styles.plain}>
        {agencies.map(agency => (
          <li key={agency.id}>
            <Link href={`/sites/${agency.id}`}>{agency.name}</Link>, {[agency.district, agency.city].filter(Boolean).join(", ")}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Rating({ site }: { site: PublicSite }) {
  const counts = site.ratingBreakdown ?? [];
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (site.averageRating === undefined) return null;
  return (
    <section className={styles.panel} aria-labelledby="note">
      <h2 id="note">Avis des élèves</h2>
      <div className={styles.rating}>
        <div>
          <p className={styles.score}>{formatRating(site.averageRating)}/5</p>
          <p className={styles.stars} aria-hidden="true">
            {"★".repeat(Math.round(site.averageRating))}
          </p>
          <p>{formatCount(site.reviewCount ?? 0)} avis</p>
        </div>
        {total > 0 ? (
          <ul className={styles.bars}>
            {counts.map((count, index) => {
              const stars = 5 - index;
              const percent = Math.round((count / total) * 100);
              return (
                <li key={stars}>
                  <span>
                    {stars} étoile{stars > 1 ? "s" : ""}
                  </span>
                  <span className={styles.track} aria-hidden="true">
                    <span style={{ width: `${percent}%` }} />
                  </span>
                  <span>{percent} %</span>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
      <ButtonLink href={`/sites/${site.id}?onglet=avis`} variant="tertiary">
        Voir tous les avis
      </ButtonLink>
    </section>
  );
}

/** Fiche publique d'une auto-école (maquette 10, en haut à droite). */
export async function SiteDetailPage({ siteId, tab }: { siteId: string; tab: SiteTab }) {
  const site = await getSiteOr404(siteId);
  const [offers, agencies, reviews] = await Promise.all([
    getSiteOffers(site.id, 0),
    getAgencies(site.organizationId),
    tab === "avis" ? getSiteReviews(site.id) : Promise.resolve([])
  ]);
  const hours = weekHours(site.openingHours);
  const baseUrl = getSiteUrl();
  const stats = [
    site.yearsExperience !== undefined ? { Icon: Award, text: `Plus de ${site.yearsExperience} ans d’expérience` } : null,
    { Icon: Users, text: "Moniteurs qualifiés" },
    site.successRate !== undefined ? { Icon: ShieldCheck, text: `Taux de réussite ${site.successRate} %` } : null
  ].filter(item => item !== null);
  // Un point fort déjà dit par un chiffre clé n'est pas répété.
  const highlights = (site.highlights ?? []).filter(item => !stats.some(stat => stat.text === item));

  return (
    <main className={styles.fiche}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "DrivingSchool",
          name: site.name,
          ...(baseUrl && site.photos?.length ? { image: site.photos.filter(local).map(photo => `${baseUrl}${photo}`) } : {}),
          ...(baseUrl ? { url: `${baseUrl}/sites/${site.id}` } : {}),
          address: { "@type": "PostalAddress", streetAddress: site.address.line, addressLocality: site.address.city, addressCountry: "CM" },
          ...(site.address.location ? { geo: { "@type": "GeoCoordinates", ...site.address.location } } : {}),
          ...(site.phone ? { telephone: site.phone } : {}),
          ...(site.reviewCount && site.averageRating !== undefined
            ? { aggregateRating: { "@type": "AggregateRating", ratingValue: site.averageRating, reviewCount: site.reviewCount } }
            : {}),
          openingHoursSpecification: site.openingHours.map(item => ({
            "@type": "OpeningHoursSpecification",
            dayOfWeek: SCHEMA_DAYS[item.day],
            opens: item.opensAt,
            closes: item.closesAt
          }))
        }}
      />
      <Hero site={site} />
      <nav aria-label="Rubriques de la fiche" className={styles.tabs}>
        {TABS.map(item => (
          <Link key={item.key} href={item.key === "a-propos" ? `/sites/${site.id}` : `/sites/${site.id}?onglet=${item.key}`} scroll={false} aria-current={item.key === tab ? "page" : undefined}>
            {item.label}
            {item.key === "avis" && site.reviewCount ? ` (${site.reviewCount})` : ""}
          </Link>
        ))}
      </nav>

      {tab === "a-propos" ? (
        <div className={styles.about}>
          <div className={styles.column}>
            <section className={styles.panel} aria-labelledby="apropos">
              <h2 id="apropos">À propos de nous</h2>
              {site.description ? <p>{site.description}</p> : null}
              {highlights.length ? (
                <ul className={styles.highlights}>
                  {highlights.map(item => (
                    <li key={item}>
                      <CheckCircle2 size={18} aria-hidden="true" focusable="false" />
                      {item}
                    </li>
                  ))}
                </ul>
              ) : null}
              <ul className={styles.stats}>
                {stats.map(({ Icon, text }) => (
                  <li key={text}>
                    <span>
                      <Icon size={20} aria-hidden="true" focusable="false" />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </section>
            <section className={styles.panel} aria-labelledby="categories">
              <h2 id="categories">Nos offres par catégorie</h2>
              <Categories offers={offers.items} siteId={site.id} />
            </section>
          </div>
          <div className={styles.column}>
            <Agencies agencies={agencies} />
            <Rating site={site} />
          </div>
        </div>
      ) : null}

      {tab === "offres" ? (
        offers.items.length === 0 ? (
          <Categories offers={[]} siteId={site.id} />
        ) : (
          <ul className={styles.cards} aria-label="Offres de formation">
            {offers.items.map(offer => (
              <li key={offer.id}>
                <OfferCard offer={offer} action={<CompareButton offerId={offer.id} offerName={offer.name} />} />
              </li>
            ))}
          </ul>
        )
      ) : null}

      {tab === "sites" ? <Agencies agencies={agencies} /> : null}

      {tab === "horaires" ? (
        <section className={styles.panel} aria-labelledby="horaires">
          <h2 id="horaires">Horaires et contacts</h2>
          <p>{formatAddress(site.address)}</p>
          {site.phone ? (
            <p>
              Téléphone : <a href={`tel:${site.phone}`}>{site.phone}</a>
            </p>
          ) : null}
          {site.email ? (
            <p>
              E-mail : <a href={`mailto:${site.email}`}>{site.email}</a>
            </p>
          ) : null}
          <dl className={styles.hours}>
            {hours.map(line => (
              <div key={line.day}>
                <dt>{line.day}</dt>
                <dd>{line.ranges}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      {tab === "equipe" ? (
        <section className={styles.panel} aria-labelledby="equipe">
          <h2 id="equipe">Notre équipe</h2>
          {site.team?.length ? null : <EmptyState title="Équipe non renseignée" description="Cette auto-école n’a pas encore présenté son équipe." />}
          <ul className={styles.cards}>
            {(site.team ?? []).map(member => (
              <li key={member.name} className={styles.member}>
                <UserRound size={32} aria-hidden="true" focusable="false" />
                <strong>{member.name}</strong>
                <span>{member.role}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab === "vehicules" ? (
        <section className={styles.panel} aria-labelledby="vehicules">
          <h2 id="vehicules">Nos véhicules</h2>
          {site.vehicles?.length ? null : <EmptyState title="Véhicules non renseignés" description="Cette auto-école n’a pas encore présenté ses véhicules." />}
          <ul className={styles.cards}>
            {(site.vehicles ?? []).map(vehicle => (
              <li key={vehicle.label} className={styles.vehicle}>
                <div>{local(vehicle.photoUrl) ? <Image src={vehicle.photoUrl!} alt="" fill sizes="(max-width: 48rem) 100vw, 20rem" /> : null}</div>
                <strong>{vehicle.label}</strong>
                <span>Permis {vehicle.licenceCategory}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab === "avis" ? (
        <div className={styles.column}>
          <Rating site={site} />
          {reviews.length === 0 ? (
            <EmptyState title="Aucun avis" description="Cette auto-école n’a pas encore reçu d’avis." />
          ) : (
            <ul className={styles.plain}>
              {reviews.map(review => (
                <li key={review.id} className={styles.panel}>
                  <p>
                    <strong>{review.rating}/5</strong> • {formatDate(review.publishedAt)}
                  </p>
                  {review.comment ? <p>{review.comment}</p> : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {tab === "faq" ? (
        <section className={styles.panel} aria-labelledby="faq">
          <h2 id="faq">Questions fréquentes</h2>
          {site.faq?.length ? null : <EmptyState title="Aucune question" description="Cette auto-école n’a pas encore publié de réponses." />}
          {(site.faq ?? []).map(item => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </section>
      ) : null}
      <CompareBar />
    </main>
  );
}
