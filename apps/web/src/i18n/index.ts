import { cache } from 'react';
import { publicText } from '@/components/site/marked';
import { getSiteData } from '@/lib/site-data';
import type { Lang } from './config';
import { en } from './en';
import { fr, type Dict } from './fr';

/** Remplace les textes modifiés dans l'admin, repérés par leur chemin (« hero.title », « method.steps.0.1 »). Une clé inconnue est ignorée. Les emplacements à remplir sont retirés : un texte resté incomplet arrive vide et son bloc ne s'affiche pas. */
function override<T>(node: T, texts: Record<string, string>, lang: Lang, path = ''): T {
  if (typeof node === 'string') {
    const t = texts[path];
    // Espaces insécables du français, pour que « ? » ne passe jamais seul à la ligne.
    return publicText(t === undefined ? node : lang === 'fr' ? t.replace(/ ([?!:;»])/g, '\u00a0$1') : t) as T;
  }
  const entries = Object.entries(node as object).map(([k, v]) => [k, override(v, texts, lang, path ? `${path}.${k}` : k)] as const);
  return (Array.isArray(node) ? entries.map(([, v]) => v) : Object.fromEntries(entries)) as T;
}

/** Côté serveur seulement : le navigateur ne reçoit que la langue affichée (voir SiteProvider). */
export const getDict = cache(async (lang: Lang): Promise<Dict> => {
  const { texts } = await getSiteData(lang);
  const base: Dict = lang === 'en' ? en : fr;
  return override(base, texts, lang);
});
export type { Dict };

/** Ce que le navigateur reçoit : les textes des pages restent côté serveur. */
export type ClientDict = Omit<Dict, 'pages'>;
