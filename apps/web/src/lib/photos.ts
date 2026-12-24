/** Photo de chaque page publique (fichiers de public/photos, sources dans PHOTOS.md). Une image choisie dans l'admin passe avant. */
const PHOTOS: Record<string, string> = {
  '/solutions': 'facade', '/solutions/automatisation-ia': 'serveurs', '/solutions/plateformes': 'code', '/solutions/presence-en-ligne': 'code', '/solutions/application-mobile': 'telephone',
  '/solutions/commerce': 'boutique', '/solutions/ecoles': 'ecole', '/solutions/cabinets': 'cabinet', '/solutions/formation-suivi': 'formation', '/solutions/digitalisation': 'tableau-de-bord', '/solutions/diagnostic-digital': 'diagnostic',
  '/secteurs': 'salle', '/secteurs/commerce': 'boutique', '/secteurs/services': 'cabinet', '/secteurs/education': 'ecole', '/secteurs/sante': 'sante', '/secteurs/ong-institutions': 'terrain',
  '/facture-electronique': 'facture', '/facture-electronique-gabon': 'facture', '/facture-normalisee-benin': 'tarifs', '/gabon': 'bureau', '/benin': 'atelier',
  '/realisations': 'dirigeant', '/tarifs': 'tarifs', '/programmes': 'echange', '/ressources': 'livres', '/formations': 'table', '/methode': 'methode', '/a-propos': 'horizon', '/faq': 'echange', '/contact': 'echange', '/rendez-vous': 'bureau', '/diagnostic': 'diagnostic', '/diagnostic-approfondi': 'diagnostic',
  '/ressources/articles/passer-du-papier-au-numerique-sans-tout-changer': 'ecrire', '/ressources/articles/ia-au-travail-donnees-a-ne-pas-partager': 'clavier',
};
/** Rubriques où une fiche ajoutée dans l'admin sans image reçoit celle de sa rubrique. */
const FALLBACK: [string, string][] = [['/ressources/articles/', 'bureau'], ['/formations/', 'table'], ['/programmes/', 'echange'], ['/solutions/', 'facade'], ['/secteurs/', 'salle']];

export function photo(path: string, cover?: string | null): string | undefined {
  const name = PHOTOS[path] ?? FALLBACK.find(([base]) => path.startsWith(base))?.[1];
  return cover || (name && `/photos/${name}.webp`);
}
