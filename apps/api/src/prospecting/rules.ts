import type { Company } from '@prisma/client';

export const COUNTRIES = { FR: 'France', BE: 'Belgique', CA: 'Canada' } as const;
export type Country = keyof typeof COUNTRIES;
export type EmailKind = 'GENERIC' | 'NAMED';

/** Base légale de prospection, propre à un pays. Modifiable dans Admin › Prospection › Règles. */
export interface LegalBasis {
  key: string;
  country: Country;
  label: string;
  /** Types d'adresse acceptés. */
  kinds: EmailKind[];
  /** Page où l'adresse a été trouvée, obligatoire. */
  needsSourceUrl: boolean;
  /** Précision obligatoire (par exemple : comment le consentement a été obtenu). */
  needsNote: boolean;
}

export const RULES_KEY = 'prospect.legalBases';

/**
 * Liste validée par l'utilisateur le 2026-12-18, à faire relire par un juriste avant les premiers envois.
 * Sources : Bercy et CCI Paris (adresses génériques), CNIL (adresses nominatives B2B), CRTC (CASL, publication bien visible).
 * Belgique : aucune source officielle trouvée, d'où la relecture demandée.
 */
export const DEFAULT_BASES: LegalBasis[] = [
  { key: 'fr-generique', country: 'FR', label: 'Adresse générique de l’entreprise (contact@, info@…)', kinds: ['GENERIC'], needsSourceUrl: false, needsNote: false },
  { key: 'fr-nominative', country: 'FR', label: 'Adresse nominative professionnelle, offre liée à la fonction, avec désinscription', kinds: ['NAMED'], needsSourceUrl: false, needsNote: false },
  { key: 'be-impersonnelle', country: 'BE', label: 'Adresse impersonnelle de l’entreprise', kinds: ['GENERIC'], needsSourceUrl: false, needsNote: false },
  { key: 'be-consentement', country: 'BE', label: 'Consentement préalable', kinds: ['GENERIC', 'NAMED'], needsSourceUrl: false, needsNote: true },
  { key: 'ca-expres', country: 'CA', label: 'Consentement exprès', kinds: ['GENERIC', 'NAMED'], needsSourceUrl: false, needsNote: true },
  { key: 'ca-publication', country: 'CA', label: 'Consentement tacite : adresse publiée par la personne, sans refus des sollicitations, message lié à sa fonction', kinds: ['GENERIC', 'NAMED'], needsSourceUrl: true, needsNote: false },
];

/** Début d'adresse des boîtes d'entreprise courantes : sert seulement à proposer un type, que l'équipe peut corriger. */
const GENERIC = /^(contact|info|infos|hello|bonjour|accueil|office|admin|sales|vente|ventes|commercial|commande|commandes|orders|service|support|direction|secretariat|team|equipe|mail|email)([.\-_]|$)/i;
export const guessKind = (email: string): EmailKind => (GENERIC.test(email.split('@')[0]) ? 'GENERIC' : 'NAMED');

/** Domaine d'un site : sans protocole, sans www, sans chemin. null si l'adresse n'en est pas une. */
export function domainOf(website?: string | null): string | null {
  if (!website?.trim()) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(website.trim()) ? website.trim() : `https://${website.trim()}`);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');
    return host.includes('.') ? host : null;
  } catch {
    return null;
  }
}

/** Ce qui empêche encore de préparer un email pour cette entreprise. Liste vide : prête. */
export function blockers(c: Pick<Company, 'country' | 'email' | 'emailKind' | 'emailCheck' | 'legalBasis' | 'legalNote' | 'sourceUrl'>, bases: LegalBasis[], unsubscribed: boolean): string[] {
  const out: string[] = [];
  if (!c.email) return ['Aucune adresse email'];
  if (unsubscribed) out.push('Cette adresse est désinscrite : elle ne doit plus être sollicitée');
  if (c.emailCheck !== 'VALID') out.push('L’adresse n’a pas passé la vérification technique');
  if (!c.emailKind) out.push('Indiquez si l’adresse est générique ou nominative');
  const basis = bases.find((b) => b.key === c.legalBasis);
  if (!basis) out.push('Choisissez une base légale');
  else {
    if (basis.country !== c.country) out.push(`La base légale choisie ne vaut pas pour ${COUNTRIES[c.country as Country] ?? c.country}`);
    if (c.emailKind && !basis.kinds.includes(c.emailKind as EmailKind)) out.push(`Cette base légale ne couvre pas une adresse ${c.emailKind === 'GENERIC' ? 'générique' : 'nominative'}`);
    if (basis.needsSourceUrl && !c.sourceUrl) out.push('Indiquez la page où la personne a publié son adresse');
    if (basis.needsNote && !c.legalNote?.trim()) out.push('Précisez comment le consentement a été obtenu');
  }
  return out;
}
