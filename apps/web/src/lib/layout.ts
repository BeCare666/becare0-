/** Ordre et affichage réglés dans l'admin. Un élément ajouté au site après coup se place à la fin, visible. */
export interface Block<K extends string = string> { key: K; on: boolean }
export const HOME_BLOCKS = ['invoice', 'build', 'automation', 'before', 'trades', 'commitments', 'figures', 'cases', 'platform', 'testimonials', 'method', 'training', 'diagnostic', 'faq', 'offers', 'problems'] as const;
/** Cachés tant que l'admin ne les affiche pas. « figures » : à activer avec de vrais chiffres (Admin › Expériences, puis Admin › Pages). */
const HIDDEN: string[] = ['figures', 'offers', 'problems'];
export const COMPANY_LINKS = ['about', 'method', 'trainings', 'faq', 'contact'] as const;

export function arrange<K extends string>(keys: readonly K[], saved?: Block[] | null): Block<K>[] {
  const known = (Array.isArray(saved) ? saved : []).filter((b): b is Block<K> => keys.includes(b.key as K));
  return [...known, ...keys.filter((k) => !known.some((b) => b.key === k)).map((key) => ({ key, on: !HIDDEN.includes(key) }))];
}
