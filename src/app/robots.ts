import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://craftcrew.in').replace(
    /\/$/,
    ''
  );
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
