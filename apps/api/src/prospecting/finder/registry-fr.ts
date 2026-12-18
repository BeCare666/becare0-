/**
 * Registre public français : API Recherche d'entreprises (recherche-entreprises.api.gouv.fr), données Sirene
 * sous Licence Ouverte 2.0. Accès libre, 7 appels par seconde au plus par adresse IP, 25 résultats par page.
 */
export const REGISTRY_FR = 'https://recherche-entreprises.api.gouv.fr/search';
export const REGISTRY_SOURCE = 'Registre public (Sirene)';
export const companyPage = (siren: string) => `https://annuaire-entreprises.data.gouv.fr/entreprise/${siren}`;
export const USER_AGENT = 'BeCare-prospection/1.0';

/** Tranches d'effectif salarié de l'Insee (nomenclature officielle). */
export const SIZES: Record<string, string> = {
  NN: 'Non employeuse', '00': '0 salarié', '01': '1 ou 2 salariés', '02': '3 à 5 salariés', '03': '6 à 9 salariés',
  '11': '10 à 19 salariés', '12': '20 à 49 salariés', '21': '50 à 99 salariés', '22': '100 à 199 salariés', '31': '200 à 249 salariés',
  '32': '250 à 499 salariés', '41': '500 à 999 salariés', '42': '1 000 à 1 999 salariés', '51': '2 000 à 4 999 salariés',
  '52': '5 000 à 9 999 salariés', '53': '10 000 salariés et plus',
};

export interface Criteria { naf: string; departments: string; sizes: string }
export interface Found { siren: string; name: string; city: string | null; naf: string | null }
export type Exclusion = 'inactive' | 'opposition' | 'partial' | 'individual' | 'not-company';
export interface Page { total: number; pages: number; found: Found[]; excluded: Record<Exclusion, number> }

const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean).join(',');

interface Result {
  siren: string; nom_raison_sociale?: string | null; nom_complet?: string | null; nature_juridique?: string | null;
  etat_administratif?: string; statut_diffusion?: string; opposition_diffusion_commerciale?: boolean | null;
  activite_principale?: string | null; complements?: { est_entrepreneur_individuel?: boolean } | null;
  siege?: { libelle_commune?: string | null } | null;
}

/**
 * Règles d'exclusion (décisions du 2026-12-18 et règles de l'Insee) :
 * - sociétés seulement : catégorie juridique 5 (sociétés commerciales) ou 6 (autres personnes morales de droit privé
 *   immatriculées, dont sociétés civiles et coopératives) ; jamais d'entrepreneur individuel ;
 * - jamais une unité en diffusion partielle (« P ») ni une unité qui s'oppose à la prospection commerciale (RGPD, art. 21).
 */
export function exclusion(r: Result): Exclusion | null {
  if (r.etat_administratif !== 'A') return 'inactive';
  if (r.opposition_diffusion_commerciale === true) return 'opposition';
  if (r.statut_diffusion !== 'O') return 'partial';
  if (r.complements?.est_entrepreneur_individuel || r.nature_juridique?.startsWith('1')) return 'individual';
  if (!/^[56]/.test(r.nature_juridique ?? '')) return 'not-company';
  return null;
}

export async function searchFrance(c: Criteria, page: number, perPage = 25): Promise<Page> {
  const q = new URLSearchParams({ etat_administratif: 'A', page: String(page), per_page: String(perPage) });
  if (list(c.naf)) q.set('activite_principale', list(c.naf));
  if (list(c.departments)) q.set('departement', list(c.departments));
  if (list(c.sizes)) q.set('tranche_effectif_salarie', list(c.sizes));
  const res = await fetch(`${REGISTRY_FR}?${q}`, { headers: { 'user-agent': USER_AGENT, accept: 'application/json' }, signal: AbortSignal.timeout(20_000) });
  if (res.status === 429) throw new Error('Registre : trop de demandes, nouvel essai au prochain passage');
  if (!res.ok) throw new Error(`Registre : réponse ${res.status}`);
  const d = (await res.json()) as { results: Result[]; total_results: number; total_pages: number };
  const excluded: Record<Exclusion, number> = { inactive: 0, opposition: 0, partial: 0, individual: 0, 'not-company': 0 };
  const found: Found[] = [];
  for (const r of d.results ?? []) {
    const why = exclusion(r);
    if (why) { excluded[why]++; continue; }
    const name = (r.nom_raison_sociale || r.nom_complet || '').trim();
    if (!/^\d{9}$/.test(r.siren) || !name) { excluded['not-company']++; continue; }
    found.push({ siren: r.siren, name: name.slice(0, 160), city: r.siege?.libelle_commune?.slice(0, 120) ?? null, naf: r.activite_principale?.slice(0, 10) ?? null });
  }
  return { total: d.total_results ?? 0, pages: d.total_pages ?? 0, found, excluded };
}
