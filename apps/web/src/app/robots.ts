import type { MetadataRoute } from 'next';
import { indexable, PRIVATE_PATHS, SITE_URL } from '@/lib/seo';

/** robots.txt : tout fermer hors production ; en production, fermer les pages privées et donner le plan du site. */
export default function robots(): MetadataRoute.Robots {
  if (!indexable()) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/', disallow: [...PRIVATE_PATHS, ...PRIVATE_PATHS.filter((p) => p !== '/admin').map((p) => `/en${p}`)] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
