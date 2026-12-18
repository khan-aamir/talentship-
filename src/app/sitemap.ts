import type { MetadataRoute } from 'next';
import { directoryStore } from '@/lib/data/store';
import { VERTICAL_CONFIG } from '@/types/listing';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://craftcrew.in').replace(
    /\/$/,
    ''
  );
  const [listings, tagPairs] = await Promise.all([
    directoryStore.getApprovedListings(),
    directoryStore.getAllUniqueVerticalTagPairs(),
  ]);

  const listingEntries: MetadataRoute.Sitemap = listings.map((item) => ({
    url: `${baseUrl}/listing/${item.slug}`,
    lastModified: new Date(item.updated_at),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const tagEntries: MetadataRoute.Sitemap = tagPairs.map(({ vertical, tag }) => ({
    url: `${baseUrl}/${VERTICAL_CONFIG[vertical].routePrefix}/${encodeURIComponent(tag)}`,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 0.7,
  }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/submit`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/refund-policy`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    ...tagEntries,
    ...listingEntries,
  ];
}
