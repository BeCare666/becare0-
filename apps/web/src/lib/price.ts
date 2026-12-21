import type { Lang } from '@/i18n/config';

const number = (n: number, lang: Lang) => new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-GB').format(n).replace(/\s/g, '\u00a0');
export const fcfa = (n: number, lang: Lang = 'fr') => `${number(n, lang)}\u00a0FCFA`;
export const euros = (n: number, lang: Lang = 'fr') => (lang === 'fr' ? `${number(n, lang)}\u00a0€` : `€${number(n, lang)}`);
