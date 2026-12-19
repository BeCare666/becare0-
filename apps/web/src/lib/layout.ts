/** Ordre et affichage réglés dans l'admin. Un élément ajouté au site après coup se place à la fin, visible. */
export interface Block<K extends string = string> { key: K; on: boolean }
export const HOME_BLOCKS = ['figures', 'platform', 'automation', 'offers', 'before', 'method', 'cases', 'testimonials', 'diagnostic', 'faq', 'problems'] as const;
/** Cachés tant que l'admin ne les affiche pas : blocs surtout faits de texte. */
const HIDDEN: string[] = ['problems'];
export const COMPANY_LINKS = ['about', 'method', 'work', 'trainings', 'resources', 'faq', 'contact'] as const;

export function arrange<K extends string>(keys: readonly K[], saved?: Block[] | null): Block<K>[] {
  const known = (Array.isArray(saved) ? saved : []).filter((b): b is Block<K> => keys.includes(b.key as K));
  return [...known, ...keys.filter((k) => !known.some((b) => b.key === k)).map((key) => ({ key, on: !HIDDEN.includes(key) }))];
}
