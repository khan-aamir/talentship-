import { getAppUrl } from '@/lib/payments/pricing';
import { VERTICAL_CONFIG, type Listing, type ListingVertical } from '@/types/listing';

const SITE_URL = getAppUrl();

export function buildListingJsonLd(listing: Listing): Record<string, unknown> {
  const canonicalUrl = `${SITE_URL}/listing/${listing.slug}`;

  if (listing.vertical === 'job') {
    const m = listing.metadata;
    const employmentTypeMap = {
      full_time: 'FULL_TIME',
      contract: 'CONTRACTOR',
      part_time: 'PART_TIME',
      internship: 'INTERN',
    };

    const schema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'JobPosting',
      title: listing.title,
      description: listing.description,
      datePosted: listing.published_at ?? listing.created_at,
      validThrough: m.expires_at ?? undefined,
      employmentType: employmentTypeMap[m.employment_type],
      url: canonicalUrl,
      directApply: true,
      hiringOrganization: {
        '@type': 'Organization',
        name: m.company_name,
        sameAs: listing.website_url,
        ...(listing.logo_url ? { logo: listing.logo_url } : {}),
      },
    };

    if (listing.region === 'Remote') {
      schema.jobLocationType = 'TELECOMMUTE';
      schema.applicantLocationRequirements = {
        '@type': 'Country',
        name: 'Worldwide / India',
      };
    } else {
      schema.jobLocation = {
        '@type': 'Place',
        address: {
          '@type': 'PostalAddress',
          addressLocality: m.location_city || (listing.region === 'India' ? 'Bengaluru' : 'Global'),
          addressCountry: listing.region === 'India' ? 'IN' : undefined,
        },
      };
    }

    if (m.salary_min || m.salary_max) {
      schema.baseSalary = {
        '@type': 'MonetaryAmount',
        currency: m.salary_currency,
        value: {
          '@type': 'QuantitativeValue',
          ...(m.salary_min != null ? { minValue: m.salary_min } : {}),
          ...(m.salary_max != null ? { maxValue: m.salary_max } : {}),
          unitText: m.salary_period === 'month' ? 'MONTH' : 'YEAR',
        },
      };
    }

    return schema;
  }

  if (listing.vertical === 'tool') {
    const m = listing.metadata;
    const price =
      m.pricing_tier === 'free' || m.pricing_tier === 'open_source'
        ? 0
        : m.starting_price_usd ?? 0;

    return {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: listing.title,
      description: listing.description,
      url: listing.website_url,
      sameAs: canonicalUrl,
      applicationCategory: m.ai_native ? 'DeveloperApplication' : 'BusinessApplication',
      operatingSystem: m.platforms.join(', ').toUpperCase(),
      offers: {
        '@type': 'Offer',
        price,
        priceCurrency: 'USD',
      },
    };
  }

  // Agency -> ProfessionalService
  const m = listing.metadata;
  const sym = m.rate_currency === 'INR' ? '₹' : '$';
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: listing.title,
    description: listing.description,
    url: listing.website_url,
    sameAs: canonicalUrl,
    areaServed: listing.region,
    priceRange: `${sym}${m.hourly_rate_min}-${sym}${m.hourly_rate_max}/hr`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: m.headquarters,
    },
  };
}

export function buildTagCollectionJsonLd(
  vertical: ListingVertical,
  tag: string,
  count: number
): Record<string, unknown> {
  const cfg = VERTICAL_CONFIG[vertical];
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${tag.toUpperCase()} ${cfg.label} | TalentShip`,
    description: `TalentShip curated ${tag} ${cfg.label.toLowerCase()} across India & Global Markets (${count} verified listings).`,
    publisher: {
      '@type': 'Organization',
      name: 'TalentShip',
      url: SITE_URL,
    },
    url: `${SITE_URL}/${cfg.routePrefix}/${encodeURIComponent(tag.toLowerCase())}`,
  };
}
