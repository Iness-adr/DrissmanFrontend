import Link from "next/link";
import { getSiteOffers, OfferCard } from "@/entities/offer";
import { formatAddress, getAgencies, getSiteOr404, SCHEMA_DAYS, SiteBadges, weekHours } from "@/entities/site";
import { CompareBar, CompareButton } from "@/features/compare-offers";
import { getSiteUrl } from "@/shared/config";
import { EmptyState, JsonLd, Pagination, pageStyles as styles } from "@/shared/ui";

export async function SiteDetailPage({ siteId, page }: { siteId: string; page: number }) {
  const site = await getSiteOr404(siteId);
  const [offers, organizationSites] = await Promise.all([getSiteOffers(site.id, page), getAgencies(site.organizationId)]);
  const agencies = organizationSites.filter(agency => agency.id !== site.id);
  const hours = weekHours(site.openingHours);
  const baseUrl = getSiteUrl();

  return (
    <main className={styles.page}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "DrivingSchool",
          name: site.name,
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
      <h1>{site.name}</h1>
      <p>{site.organizationName}</p>
      <SiteBadges verified={site.verified} averageRating={site.averageRating} reviewCount={site.reviewCount} />

      <section className={styles.panel} aria-labelledby="infos">
        <h2 id="infos">Informations pratiques</h2>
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
        <p>Catégories de permis : {site.licenceCategories.join(", ")}</p>
      </section>

      {hours.length > 0 ? (
        <section className={styles.panel} aria-labelledby="horaires">
          <h2 id="horaires">Horaires</h2>
          <dl className={styles.hours}>
            {hours.map(line => (
              <div key={line.day} style={{ display: "contents" }}>
                <dt>{line.day}</dt>
                <dd>{line.ranges}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <section aria-labelledby="offres">
        <h2 id="offres">Offres de formation</h2>
        {offers.items.length === 0 ? (
          <EmptyState title="Aucune offre publiée" description="Cette auto-école n’a pas encore publié d’offre pour ce site." />
        ) : (
          <ul className={styles.grid}>
            {offers.items.map(offer => (
              <li key={offer.id}>
                <OfferCard offer={offer} action={<CompareButton offerId={offer.id} offerName={offer.name} />} />
              </li>
            ))}
          </ul>
        )}
        {offers.totalItems > offers.size ? (
          <Pagination
            page={offers.page}
            size={offers.size}
            totalItems={offers.totalItems}
            hrefFor={target => (target === 0 ? `/sites/${site.id}` : `/sites/${site.id}?page=${target + 1}`)}
          />
        ) : null}
      </section>

      {agencies.length > 0 ? (
        <section className={styles.panel} aria-labelledby="agences">
          <h2 id="agences">Autres agences</h2>
          <ul>
            {agencies.map(agency => (
              <li key={agency.id}>
                <Link href={`/sites/${agency.id}`}>{agency.name}</Link>, {[agency.district, agency.city].filter(Boolean).join(", ")}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <CompareBar />
    </main>
  );
}
