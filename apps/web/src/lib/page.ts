import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDict } from '@/i18n';
import { isLang, lp, type Lang } from '@/i18n/config';
import { getSiteData } from './site-data';

export type LangProps = { params: Promise<{ lang: string }> };
export type SlugProps = { params: Promise<{ lang: string; slug: string }> };

export async function pageContext(params: LangProps['params']) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return { lang, d: await getDict(lang), L: (p: string) => lp(lang, p) };
}

/** Titre, description, adresse canonique, équivalent dans l'autre langue et image de partage (celle de la page, sinon celle choisie dans l'admin). */
export async function pageMeta(lang: Lang, path: string, title: string, description?: string, cover?: string | null): Promise<Metadata> {
  const image = cover || (await getSiteData(lang)).images.share?.url;
  return {
    title, description,
    alternates: { canonical: lp(lang, path), languages: { fr: path, en: lp('en', path), 'x-default': path } },
    openGraph: { siteName: 'BeCare', type: 'website', locale: lang === 'fr' ? 'fr_FR' : 'en_GB', title, description, ...(image ? { images: [image] } : {}) },
  };
}
