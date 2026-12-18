/** Français sans préfixe, anglais sous /en. */
export const LANGS = ['fr', 'en'] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (v: unknown): v is Lang => v === 'fr' || v === 'en';

/** Préfixe un chemin interne : /contact → /en/contact. */
export const lp = (lang: Lang, path: string) => (lang === 'fr' ? path : path === '/' ? '/en' : `/en${path}`);

/** /en/contact → /contact. « /fr » est aussi retiré : c'est l'adresse interne vue pendant le rendu serveur. */
export const barePath = (pathname: string) => (/^\/(en|fr)(\/|$)/.test(pathname) ? pathname.slice(3) || '/' : pathname);
