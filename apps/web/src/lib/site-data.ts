import { cache } from 'react';
import { API_URL } from './api';
import { CONTACT_DEFAULTS } from './contacts';
import type { Lang } from '@/i18n/config';
import type { Block } from './layout';

export interface MenuEntry { slug: string; icon: string; title: string; short: string }
export interface SiteData {
  settings: Record<string, string>;
  texts: Record<string, string>;
  images: Record<string, { url: string; alt: string }>;
  /** Rubriques qui ont au moins un contenu publié : les autres n'apparaissent pas dans les menus. */
  has: { cases: boolean; articles: boolean; trainings: boolean; deep?: boolean };
  /** Solutions et secteurs publiés. */
  menu: { solutions: MenuEntry[]; sectors: MenuEntry[] };
  layouts: { home?: Block[]; company?: Block[] };
}
const EMPTY: SiteData = { settings: CONTACT_DEFAULTS, texts: {}, images: {}, has: { cases: false, articles: false, trainings: false }, menu: { solutions: [], sectors: [] }, layouts: {} };

/** Lecture côté serveur. API injoignable : le site s'affiche avec les textes du dictionnaire, sans planter. */
export const getSiteData = cache(async (lang: Lang): Promise<SiteData> => {
  try {
    const res = await fetch(`${API_URL}/site/${lang}`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(5000) });
    // Complété par EMPTY : le cache peut encore contenir la réponse d'une version plus ancienne de l'API.
    if (!res.ok) return EMPTY;
    const data = (await res.json()) as Partial<SiteData>;
    return { ...EMPTY, ...data, settings: { ...CONTACT_DEFAULTS, ...data.settings } };
  } catch {
    return EMPTY;
  }
});
