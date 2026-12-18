import type { Lang } from '@/i18n/config';

export const fcfa = (n: number, lang: Lang = 'fr') => `${new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-GB').format(n).replace(/\s/g, '\u00a0')}\u00a0FCFA`;
