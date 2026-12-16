import type { MetadataRoute } from 'next';
import { getAppUrl } from '@/lib/payments/pricing';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/tools/',
          '/jobs/',
          '/agencies/',
          '/listing/',
          '/submit',
          '/privacy',
          '/terms',
          '/refund-policy',
        ],
        disallow: ['/admin', '/api/', '/login'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
