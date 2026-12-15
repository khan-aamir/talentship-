'use client';

import Link from 'next/link';
import {
  ArrowUpRight,
  BadgeCheck,
  Briefcase,
  Building2,
  Globe2,
  MapPin,
  Plane,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  formatAgencyRate,
  formatDaysRemaining,
  formatProjectSize,
  formatSalaryRange,
  formatToolPricing,
} from '@/lib/utils/formatters';
import { isActiveFeatured, VERTICAL_CONFIG, type Listing } from '@/types/listing';

interface ListingCardProps {
  listing: Listing;
}

export function trackOutboundClick(listingId: string) {
  try {
    const url = `/api/listings/${listingId}/click`;
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      navigator.sendBeacon(url);
    } else {
      fetch(url, { method: 'POST', keepalive: true }).catch(() => {});
    }
  } catch {
    // non-blocking telemetry
  }
}

export function ListingCard({ listing }: ListingCardProps) {
  const featured = isActiveFeatured(listing);
  const cfg = VERTICAL_CONFIG[listing.vertical];
  const outboundUrl =
    listing.vertical === 'job' ? listing.metadata.apply_url : listing.website_url;
  const featuredLeft = featured ? formatDaysRemaining(listing.featured_until) : null;

  return (
    <article
      className={`group relative flex flex-col justify-between rounded-xl border bg-white p-4 transition-all dark:bg-slate-900 sm:p-5 ${
        featured
          ? 'border-amber-300 ring-1 ring-amber-200/80 hover:border-amber-400 dark:border-amber-500/50 dark:ring-amber-500/20 dark:hover:border-amber-400'
          : 'border-slate-200 hover:border-slate-900 dark:border-slate-800 dark:hover:border-slate-600'
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            {/* Monogram / Logo */}
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border text-sm font-bold ${
                featured
                  ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
              }`}
            >
              {listing.title.slice(0, 2).toUpperCase()}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <Link
                  href={`/listing/${listing.slug}`}
                  className="text-base font-semibold tracking-tight text-slate-900 hover:text-orange-600 dark:text-slate-50 dark:hover:text-orange-400"
                >
                  {listing.title}
                </Link>

                {listing.is_verified && (
                  <span
                    title="Editorially Verified"
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                  >
                    <BadgeCheck className="h-3 w-3" />
                    Verified
                  </span>
                )}

                {featured && (
                  <span
                    title={featuredLeft ? `Featured (${featuredLeft})` : 'Featured Spotlight'}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/80 dark:text-amber-300"
                  >
                    <Star className="h-3 w-3 fill-amber-500 text-amber-600 dark:fill-amber-400 dark:text-amber-400" />
                    Featured
                  </span>
                )}
              </div>

              {listing.vertical === 'job' && (
                <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                  {listing.metadata.company_name}
                  {listing.metadata.location_city ? ` · ${listing.metadata.location_city}` : ''}
                </p>
              )}

              {listing.vertical === 'agency' && (
                <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                  HQ: {listing.metadata.headquarters} · Team {listing.metadata.team_size.replace('_', '–')}
                </p>
              )}
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {listing.region === 'Remote' ? (
              <Globe2 className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
            ) : (
              <MapPin className="h-3 w-3 text-slate-500 dark:text-slate-400" />
            )}
            {listing.region}
          </span>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {listing.tagline}
        </p>

        {/* Levels.fyi-style structured metadata strip */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-y border-slate-100 py-2.5 text-xs dark:border-slate-800">
          {listing.vertical === 'tool' && (
            <>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-900 tabular-nums dark:bg-slate-800 dark:text-slate-100">
                {formatToolPricing(listing.metadata)}
              </span>
              {listing.metadata.ai_native && (
                <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 font-medium text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                  <Sparkles className="h-3 w-3" />
                  AI-Native
                </span>
              )}
              {listing.metadata.made_in_india && (
                <span className="rounded-md bg-orange-50 px-2 py-0.5 font-medium text-orange-700 dark:bg-orange-950/70 dark:text-orange-300">
                  Built in India
                </span>
              )}
            </>
          )}

          {listing.vertical === 'job' && (
            <>
              <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono font-semibold text-white tabular-nums dark:bg-slate-100 dark:text-slate-950">
                {formatSalaryRange(listing.metadata)}
              </span>
              {listing.metadata.visa_sponsorship && (
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                  <Plane className="h-3 w-3" />
                  Visa Sponsored
                </span>
              )}
              {listing.metadata.relocation_support && (
                <span className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 font-medium text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
                  <Briefcase className="h-3 w-3" />
                  Relocation
                </span>
              )}
            </>
          )}

          {listing.vertical === 'agency' && (
            <>
              <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono font-semibold text-white tabular-nums dark:bg-slate-100 dark:text-slate-950">
                {formatAgencyRate(listing.metadata)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono font-medium text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200">
                <Building2 className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                {formatProjectSize(listing.metadata.min_project_size)}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Footer: Programmatic Tag Links + Actions */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {listing.tags.slice(0, 4).map((tag) => (
            <Link
              key={tag}
              href={`/${cfg.routePrefix}/${encodeURIComponent(tag)}`}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white"
            >
              #{tag}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/listing/${listing.slug}`}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white"
          >
            Details
          </Link>
          <a
            href={outboundUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackOutboundClick(listing.id)}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-orange-600 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-orange-500 dark:hover:text-white"
          >
            {cfg.ctaLabel}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}
