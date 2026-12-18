/** 150000 → « 150 000 FCFA » (« 150,000 FCFA » en anglais). */
export const fcfa = (n: number, lang: string) => `${new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'fr-FR').format(n)}\u00a0FCFA`;

/** Date à l'heure du Bénin : « 18 décembre 2026 ». */
export const longDate = (iso: string, lang: string) =>
  new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Africa/Porto-Novo', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));

/** « Payer {amount} » → « Payer 75 000 FCFA ». */
export const fill = (text: string, amount: string) => text.replace('{amount}', amount);
