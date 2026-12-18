import type { MetadataRoute } from 'next';
import { LANGS, lp } from '@/i18n/config';
import { getList, type Kind } from '@/lib/content';
import { getSiteData } from '@/lib/site-data';
import { SITE_URL } from '@/lib/seo';

/** Relu toutes les heures : les contenus ajoutés dans l'admin y apparaissent sans recompiler. */
export const revalidate = 3600;

const LISTS: [Kind, string][] = [['solutions', '/solutions'], ['sectors', '/secteurs'], ['cases', '/realisations'], ['articles', '/ressources'], ['trainings', '/formations']];

/** Une entrée par page publique, avec son équivalent dans l'autre langue. Les pages vides (marquées noindex) n'y figurent pas. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = await getSiteData('fr');
  const paths: { path: string; at?: string | null }[] = [
    '/', '/solutions', '/secteurs', '/methode', '/a-propos', '/faq', '/contact', '/diagnostic', '/rendez-vous', '/mentions-legales', '/confidentialite',
    ...(site.has.cases ? ['/realisations'] : []), ...(site.has.articles ? ['/ressources'] : []), ...(site.has.trainings ? ['/formations'] : []), ...(site.has.deep ? ['/diagnostic-approfondi'] : []),
  ].map((path) => ({ path }));
  for (const [kind, base] of LISTS) {
    for (const item of (await getList('fr', kind)) ?? []) paths.push({ path: `${base}/${item.slug}`, at: item.publishedAt });
  }
  return paths.map(({ path, at }) => ({
    url: `${SITE_URL}${lp('fr', path)}`,
    ...(at ? { lastModified: at } : {}),
    alternates: { languages: Object.fromEntries([...LANGS.map((l) => [l, `${SITE_URL}${lp(l, path)}`]), ['x-default', `${SITE_URL}${path}`]]) },
  }));
}
