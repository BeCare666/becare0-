export enum Locale { fr = 'fr', en = 'en' }

/** Les rendez-vous sont toujours exprimés à l'heure du Bénin. */
export const beninDate = (d: Date, locale: string) =>
  new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Africa/Porto-Novo', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);

/** { titleFr, titleEn, slug } → { title, slug } dans la langue demandée. */
export function localize(rows: object[], locale: Locale): Record<string, unknown>[] {
  const [keep, drop] = locale === 'fr' ? ['Fr', 'En'] : ['En', 'Fr'];
  return rows.map((row) => Object.fromEntries(
    Object.entries(row).filter(([k]) => !k.endsWith(drop)).map(([k, v]) => [k.endsWith(keep) ? k.slice(0, -2) : k, v]),
  ));
}
