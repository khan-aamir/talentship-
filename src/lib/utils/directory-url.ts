import type { DirectoryFilters } from '@/components/directory/FilterSidebar';
import type { ListingVertical } from '@/types/listing';

export const TAB_CHANGE_EVENT = 'talentship:tabchange';

export function parseVerticalParam(params: URLSearchParams): ListingVertical | null {
  const raw = (params.get('tab') || params.get('category') || '').toLowerCase().trim();
  if (raw === 'tool' || raw === 'tools') return 'tool';
  if (raw === 'job' || raw === 'jobs') return 'job';
  if (raw === 'agency' || raw === 'agencies') return 'agency';
  return null;
}

export function buildHomeUrl(filters: DirectoryFilters): string {
  const params = new URLSearchParams();
  params.set('tab', filters.vertical);
  if (filters.region !== 'All') params.set('region', filters.region);
  if (filters.selectedTags.length > 0) params.set('tags', filters.selectedTags.join(','));
  if (filters.verifiedOnly) params.set('verified', 'true');
  if (filters.visaOnly) params.set('visa', 'true');
  if (filters.pricingTier !== 'all') params.set('pricing', filters.pricingTier);
  if (filters.query.trim()) params.set('q', filters.query.trim());
  return `/?${params.toString()}`;
}

export function emitTabChange(vertical: ListingVertical) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<{ vertical: ListingVertical }>(TAB_CHANGE_EVENT, {
      detail: { vertical },
    })
  );
}
