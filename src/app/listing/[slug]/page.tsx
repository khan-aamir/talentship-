import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Globe2,
  MapPin,
  MousePointerClick,
  Plane,
  Star,
} from 'lucide-react';
import { JsonLd } from '@/components/detail/JsonLd';
import { OutboundVisitButton } from '@/components/detail/OutboundVisitButton';
import { directoryStore } from '@/lib/data/store';
import { buildListingJsonLd } from '@/lib/seo/jsonld';
import {
  formatAgencyRate,
  formatDaysRemaining,
  formatProjectSize,
  formatSalaryRange,
  formatToolPricing,
} from '@/lib/utils/formatters';
import { isActiveFeatured, VERTICAL_CONFIG } from '@/types/listing';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = await directoryStore.getApprovedBySlug(slug);
  if (!listing) {
    return { title: 'Listing Not Found' };
  }

  const cfg = VERTICAL_CONFIG[listing.vertical];
  const suffix =
    listing.vertical === 'job' ? `${listing.metadata.company_name}` : cfg.shortLabel;

  return {
    title: `${listing.title} — ${suffix}`,
    description: listing.tagline.slice(0, 155),
    alternates: {
      canonical: `/listing/${listing.slug}`,
    },
    openGraph: {
      title: `${listing.title} | TalentShip`,
      description: listing.tagline,
      siteName: 'TalentShip',
      type: 'article',
    },
  };
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = await directoryStore.getApprovedBySlug(slug);

  if (!listing) {
    notFound();
  }

  const cfg = VERTICAL_CONFIG[listing.vertical];
  const featured = isActiveFeatured(listing);
  const featuredRemaining = featured ? formatDaysRemaining(listing.featured_until) : null;
  const outboundUrl =
    listing.vertical === 'job' ? listing.metadata.apply_url : listing.website_url;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <JsonLd data={buildListingJsonLd(listing)} />

      <Link
        href={`/?tab=${listing.vertical}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to {cfg.label}
      </Link>

      <article className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        {/* Top Hero */}
        <div className="flex flex-col justify-between gap-5 border-b border-slate-100 pb-6 dark:border-slate-800 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-lg font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              {listing.title.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {cfg.shortLabel}
                </span>
                {listing.is_verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified
                  </span>
                )}
                {featured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/80 dark:text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-400" />
                    Featured {featuredRemaining ? `· ${featuredRemaining}` : ''}
                  </span>
                )}
              </div>

              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
                {listing.title}
              </h1>

              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                {listing.vertical === 'job' && (
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {listing.metadata.company_name}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  {listing.region === 'Remote' ? (
                    <Globe2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  ) : (
                    <MapPin className="h-4 w-4 text-slate-400" />
                  )}
                  {listing.vertical === 'job' && listing.metadata.location_city
                    ? `${listing.metadata.location_city} (${listing.region})`
                    : listing.region}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  <MousePointerClick className="h-3.5 w-3.5" />
                  {listing.clicks_count.toLocaleString()} outbound clicks
                </span>
              </div>
            </div>
          </div>

          <OutboundVisitButton
            listingId={listing.id}
            href={outboundUrl}
            label={cfg.ctaLabel}
          />
        </div>

        {/* Levels.fyi-Style Structured Metadata Grid */}
        <div className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950 sm:grid-cols-3">
          {listing.vertical === 'tool' && (
            <>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Pricing
                </span>
                <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-slate-50">
                  {formatToolPricing(listing.metadata)}
                </p>
              </div>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Platforms
                </span>
                <p className="mt-1 text-sm font-semibold uppercase text-slate-900 dark:text-slate-100">
                  {listing.metadata.platforms.join(' · ')}
                </p>
              </div>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Ecosystem Flags
                </span>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {[
                    listing.metadata.ai_native ? 'AI-Native' : null,
                    listing.metadata.made_in_india ? 'Built in India' : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Global SaaS'}
                </p>
              </div>
            </>
          )}

          {listing.vertical === 'job' && (
            <>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Compensation
                </span>
                <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-slate-50">
                  {formatSalaryRange(listing.metadata)}
                </p>
              </div>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Visa &amp; Relocation
                </span>
                <div className="mt-1 flex flex-wrap gap-1.5 text-xs font-semibold">
                  {listing.metadata.visa_sponsorship ? (
                    <span className="inline-flex items-center gap-1 rounded bg-indigo-100 px-2 py-0.5 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300">
                      <Plane className="h-3 w-3" /> Visa Sponsored
                    </span>
                  ) : (
                    <span className="text-slate-600 dark:text-slate-300">
                      No Visa Required / Local
                    </span>
                  )}
                  {listing.metadata.relocation_support && (
                    <span className="inline-flex items-center gap-1 rounded bg-teal-100 px-2 py-0.5 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
                      <Briefcase className="h-3 w-3" /> Relocation
                    </span>
                  )}
                </div>
              </div>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Role Type &amp; Level
                </span>
                <p className="mt-1 text-sm font-semibold capitalize text-slate-900 dark:text-slate-100">
                  {listing.metadata.employment_type.replace('_', ' ')} ·{' '}
                  {listing.metadata.experience_level.replace('_', '/')}
                </p>
              </div>
            </>
          )}

          {listing.vertical === 'agency' && (
            <>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Hourly Rate Band
                </span>
                <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-slate-50">
                  {formatAgencyRate(listing.metadata)}
                </p>
              </div>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Minimum Engagement
                </span>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {formatProjectSize(listing.metadata.min_project_size)}
                </p>
              </div>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Headquarters &amp; Size
                </span>
                <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {listing.metadata.headquarters} ({listing.metadata.team_size.replace('_', '–')})
                </p>
              </div>
            </>
          )}
        </div>

        {/* Overview & Description */}
        <div className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Overview
          </h2>
          <p className="mt-2 text-base font-medium text-slate-800 dark:text-slate-100">
            {listing.tagline}
          </p>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {listing.description}
          </p>
        </div>

        {listing.vertical === 'agency' && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Core Capabilities
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {listing.metadata.core_services.map((service) => (
                <span
                  key={service}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {service}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Tags */}
        <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Index Tags:
            </span>
            {listing.tags.map((tag) => (
              <Link
                key={tag}
                href={`/${cfg.routePrefix}/${encodeURIComponent(tag)}`}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-400 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white"
              >
                #{tag}
              </Link>
            ))}
          </div>
        </div>
      </article>
    </div>
  );
}
