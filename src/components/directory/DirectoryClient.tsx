'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { FilterSidebar, type DirectoryFilters } from '@/components/directory/FilterSidebar';
import { ListingCard } from '@/components/directory/ListingCard';
import {
  buildHomeUrl,
  emitTabChange,
  parseVerticalParam,
  TAB_CHANGE_EVENT,
} from '@/lib/utils/directory-url';
import {
  isActiveFeatured,
  VERTICAL_CONFIG,
  type Listing,
  type ListingVertical,
  type ToolMetadata,
} from '@/types/listing';

interface DirectoryClientProps {
  listings: Listing[];
  initialVertical?: ListingVertical;
  lockedTag?: string;
  heading?: string;
  subheading?: string;
}

const VALID_PRICING_TIERS = new Set(['free', 'freemium', 'paid', 'open_source']);

function parseFiltersFromLocation(
  initialVertical: ListingVertical,
  lockedTag?: string
): DirectoryFilters {
  const params = new URLSearchParams(window.location.search);
  const parsedVertical = lockedTag ? initialVertical : parseVerticalParam(params) ?? initialVertical;
  const regionParam = params.get('region');
  const tagsParam = params.get('tags');
  const pricingParam = params.get('pricing') ?? 'all';

  return {
    vertical: parsedVertical,
    region:
      regionParam === 'India' || regionParam === 'Global' || regionParam === 'Remote'
        ? regionParam
        : 'All',
    selectedTags: lockedTag
      ? [lockedTag.toLowerCase()]
      : tagsParam
      ? tagsParam
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean)
      : [],
    verifiedOnly: params.get('verified') === 'true',
    visaOnly: params.get('visa') === 'true',
    pricingTier: VALID_PRICING_TIERS.has(pricingParam)
      ? (pricingParam as ToolMetadata['pricing_tier'])
      : 'all',
    query: params.get('q') ?? '',
  };
}

export function DirectoryClient({
  listings,
  initialVertical = 'tool',
  lockedTag,
  heading,
  subheading,
}: DirectoryClientProps) {
  const pathname = usePathname();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Deterministic initial state for zero-flash SSR + hydration
  const [filters, setFilters] = useState<DirectoryFilters>(() => ({
    vertical: initialVertical,
    region: 'All',
    selectedTags: lockedTag ? [lockedTag.toLowerCase()] : [],
    verifiedOnly: false,
    visaOnly: false,
    pricingTier: 'all',
    query: '',
  }));

  // Hydrate initial query params on mount & listen for instant Navbar tab events
  useEffect(() => {
    if (pathname !== '/' || lockedTag) return;

    setFilters(parseFiltersFromLocation(initialVertical, lockedTag));

    const onTabChange = (e: Event) => {
      const detail = (e as CustomEvent<{ vertical?: ListingVertical }>).detail;
      if (!detail?.vertical) return;
      const nextVertical = detail.vertical;
      setFilters((prev) =>
        prev.vertical === nextVertical
          ? prev
          : {
              ...prev,
              vertical: nextVertical,
              selectedTags: [],
              visaOnly: false,
              pricingTier: 'all',
            }
      );
    };

    const onPopState = () => {
      setFilters(parseFiltersFromLocation(initialVertical, lockedTag));
    };

    window.addEventListener(TAB_CHANGE_EVENT, onTabChange);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener(TAB_CHANGE_EVENT, onTabChange);
      window.removeEventListener('popstate', onPopState);
    };
  }, [pathname, lockedTag, initialVertical]);

  // 0ms non-blocking URL sync via window.history.replaceState (no server round-trip)
  const updateFilters = (next: DirectoryFilters) => {
    const verticalChanged = next.vertical !== filters.vertical;
    setFilters(next);

    if (pathname !== '/' || lockedTag) return;

    window.history.replaceState(null, '', buildHomeUrl(next));
    if (verticalChanged) {
      emitTabChange(next.vertical);
    }
  };

  const resetFilters = () => {
    updateFilters({
      vertical: filters.vertical,
      region: 'All',
      selectedTags: lockedTag ? [lockedTag.toLowerCase()] : [],
      verifiedOnly: false,
      visaOnly: false,
      pricingTier: 'all',
      query: '',
    });
  };

  const verticalListings = useMemo(
    () => listings.filter((item) => item.vertical === filters.vertical),
    [listings, filters.vertical]
  );

  const availableTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of verticalListings) {
      for (const t of item.tags) {
        const key = t.toLowerCase();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }, [verticalListings]);

  const filteredListings = useMemo(() => {
    const q = filters.query.trim().toLowerCase();

    return verticalListings
      .filter((item) => {
        if (filters.region !== 'All' && item.region !== filters.region) return false;
        if (filters.verifiedOnly && !item.is_verified) return false;
        if (
          filters.selectedTags.length > 0 &&
          !filters.selectedTags.every((t) => item.tags.includes(t))
        ) {
          return false;
        }
        if (filters.visaOnly && item.vertical === 'job' && !item.metadata.visa_sponsorship) {
          return false;
        }
        if (
          filters.pricingTier !== 'all' &&
          item.vertical === 'tool' &&
          item.metadata.pricing_tier !== filters.pricingTier
        ) {
          return false;
        }
        if (q) {
          const haystack = [
            item.title,
            item.tagline,
            item.region,
            ...item.tags,
            item.vertical === 'job' ? item.metadata.company_name : '',
            item.vertical === 'job' ? item.metadata.location_city ?? '' : '',
            item.vertical === 'agency' ? item.metadata.headquarters : '',
            ...(item.vertical === 'agency' ? item.metadata.core_services : []),
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aFeat = isActiveFeatured(a) ? 1 : 0;
        const bFeat = isActiveFeatured(b) ? 1 : 0;
        if (aFeat !== bFeat) return bFeat - aFeat;
        return (
          new Date(b.published_at ?? b.created_at).getTime() -
          new Date(a.published_at ?? a.created_at).getTime()
        );
      });
  }, [verticalListings, filters]);

  const activeCfg = VERTICAL_CONFIG[filters.vertical];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      {/* Hero Banner */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-7">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              TalentShip · India &amp; Global Markets
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
              {heading ?? activeCfg.label}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 sm:text-base">
              {subheading ?? activeCfg.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lockedTag && (
              <Link
                href={`/?tab=${filters.vertical}`}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                View All {activeCfg.shortLabel}
              </Link>
            )}
            <Link
              href="/submit"
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-orange-600 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-orange-500 dark:hover:text-white"
            >
              Get Featured Spotlight →
            </Link>
          </div>
        </div>

        {/* Real-time Search */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={filters.query}
              onChange={(e) => updateFilters({ ...filters, query: e.target.value })}
              placeholder={`Search ${activeCfg.label.toLowerCase()} by name, stack, company, or city...`}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 transition-colors focus:border-slate-900 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-slate-500"
            />
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
            {filters.selectedTags.length > 0 && (
              <span className="rounded-full bg-orange-600 px-1.5 py-0.5 text-[10px] text-white">
                {filters.selectedTags.length}
              </span>
            )}
          </button>
        </div>
      </section>

      {/* Main Content Grid: Sidebar + Results */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-20">
            <FilterSidebar
              filters={filters}
              availableTags={availableTags}
              onChange={updateFilters}
              onReset={resetFilters}
            />
          </div>
        </div>

        {mobileFiltersOpen && (
          <div className="lg:hidden">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Active Filters
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <X className="h-4 w-4" /> Close
              </button>
            </div>
            <FilterSidebar
              filters={filters}
              availableTags={availableTags}
              onChange={updateFilters}
              onReset={resetFilters}
            />
          </div>
        )}

        <div className="lg:col-span-9">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing{' '}
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                {filteredListings.length}
              </strong>{' '}
              {filteredListings.length === 1 ? 'listing' : 'listings'}
              {filters.region !== 'All' ? ` in ${filters.region}` : ''}
              {filters.selectedTags.length > 0
                ? ` tagged ${filters.selectedTags.map((t) => `#${t}`).join(', ')}`
                : ''}
            </span>
            <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
              Sorted: Featured first · Latest
            </span>
          </div>

          {filteredListings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <p className="text-base font-semibold text-slate-900 dark:text-slate-50">
                No listings match these exact filters
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Try clearing a tag or switching region to India, Global, or Remote.
              </p>
              <div className="mt-4 flex justify-center gap-2">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  Clear All Filters
                </button>
                <Link
                  href="/submit"
                  className="rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                >
                  Submit Missing Listing
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredListings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
