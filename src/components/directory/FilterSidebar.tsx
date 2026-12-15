'use client';

import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { ListingRegion, ListingVertical, ToolMetadata } from '@/types/listing';

export interface DirectoryFilters {
  vertical: ListingVertical;
  region: 'All' | ListingRegion;
  selectedTags: string[];
  verifiedOnly: boolean;
  visaOnly: boolean;
  pricingTier: 'all' | ToolMetadata['pricing_tier'];
  query: string;
}

interface FilterSidebarProps {
  filters: DirectoryFilters;
  availableTags: Array<{ tag: string; count: number }>;
  onChange: (next: DirectoryFilters) => void;
  onReset: () => void;
}

const REGIONS: Array<'All' | ListingRegion> = ['All', 'India', 'Global', 'Remote'];
const VERTICALS: Array<{ id: ListingVertical; label: string }> = [
  { id: 'tool', label: 'AI & SaaS Tools' },
  { id: 'job', label: 'Tech & Relocation Jobs' },
  { id: 'agency', label: 'Vetted B2B Agencies' },
];

export function FilterSidebar({
  filters,
  availableTags,
  onChange,
  onReset,
}: FilterSidebarProps) {
  const toggleTag = (tag: string) => {
    const exists = filters.selectedTags.includes(tag);
    const nextTags = exists
      ? filters.selectedTags.filter((t) => t !== tag)
      : [...filters.selectedTags, tag];
    onChange({ ...filters, selectedTags: nextTags });
  };

  const hasActiveFilters =
    filters.region !== 'All' ||
    filters.selectedTags.length > 0 ||
    filters.verifiedOnly ||
    filters.visaOnly ||
    filters.pricingTier !== 'all' ||
    filters.query.trim().length > 0;

  return (
    <aside className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-50">
          <SlidersHorizontal className="h-4 w-4 text-slate-500 dark:text-slate-400" />
          Facets &amp; Filters
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-medium text-orange-600 hover:text-orange-700 dark:text-orange-400 dark:hover:text-orange-300"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        )}
      </div>

      {/* Category / Vertical */}
      <div className="mt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Category
        </h3>
        <div className="mt-2 space-y-1">
          {VERTICALS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() =>
                onChange({
                  ...filters,
                  vertical: v.id,
                  selectedTags: [],
                  visaOnly: false,
                  pricingTier: 'all',
                })
              }
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                filters.vertical === v.id
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <span>{v.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Region */}
      <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Region
        </h3>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {REGIONS.map((region) => (
            <button
              key={region}
              type="button"
              onClick={() => onChange({ ...filters, region })}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                filters.region === region
                  ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-950'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-slate-600'
              }`}
            >
              {region}
            </button>
          ))}
        </div>
      </div>

      {/* Trust & Vertical-Specific Toggles */}
      <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Verification &amp; Perks
        </h3>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800/70">
          <span>Verified Only</span>
          <input
            type="checkbox"
            checked={filters.verifiedOnly}
            onChange={(e) => onChange({ ...filters, verifiedOnly: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 accent-slate-900 dark:accent-orange-500"
          />
        </label>

        {filters.vertical === 'job' && (
          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800/70">
            <span>Visa Sponsorship</span>
            <input
              type="checkbox"
              checked={filters.visaOnly}
              onChange={(e) => onChange({ ...filters, visaOnly: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 accent-slate-900 dark:accent-orange-500"
            />
          </label>
        )}

        {filters.vertical === 'tool' && (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Pricing Tier
            </label>
            <select
              value={filters.pricingTier}
              onChange={(e) =>
                onChange({
                  ...filters,
                  pricingTier: e.target.value as DirectoryFilters['pricingTier'],
                })
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-slate-500"
            >
              <option value="all">All Pricing Tiers</option>
              <option value="free">Free</option>
              <option value="freemium">Freemium</option>
              <option value="paid">Paid</option>
              <option value="open_source">Open Source</option>
            </select>
          </div>
        )}
      </div>

      {/* Tags */}
      <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Tags ({availableTags.length})
        </h3>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {availableTags.map(({ tag, count }) => {
            const active = filters.selectedTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'border-orange-600 bg-orange-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-500'
                }`}
              >
                <span>#{tag}</span>
                <span className={active ? 'text-orange-100' : 'text-slate-400 dark:text-slate-500'}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
