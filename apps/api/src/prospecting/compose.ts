import type { Company } from '@prisma/client';
import type { PrismaService } from '../common/prisma.service';

/** Listes reprises de la présentation BeCare (validées le 2026-12-18), modifiables dans Admin › Modèles d'emails. */
export interface Item { key: string; label: string }
export const DEFAULT_CATEGORIES: Item[] = [
  { key: 'distributeurs', label: 'Distributeurs et grossistes' },
  { key: 'commerce', label: 'Entreprises commerciales' },
  { key: 'pme', label: 'PME' },
  { key: 'services', label: 'Entreprises de services' },
  { key: 'presence', label: 'Présence numérique à améliorer' },
];
export const DEFAULT_SERVICES: Item[] = [
  { key: 'site', label: 'Création de sites Internet professionnels' },
  { key: 'plateforme', label: 'Développement de plateformes web' },
  { key: 'application', label: 'Développement d’applications métier' },
  { key: 'ecommerce', label: 'Solutions e-commerce' },
  { key: 'automatisation', label: 'Automatisation des processus d’entreprise' },
  { key: 'maintenance', label: 'Maintenance et accompagnement technique' },
];
export const SETTINGS = { categories: 'prospect.categories', services: 'prospect.services', sender: 'prospect.sender', dailyLimit: 'prospect.dailyLimit' } as const;

const COUNTRY_NAMES: Record<string, { fr: string; en: string }> = { FR: { fr: 'France', en: 'France' }, BE: { fr: 'Belgique', en: 'Belgium' }, CA: { fr: 'Canada', en: 'Canada' } };

/** Variables utilisables dans un modèle, avec leur description pour l'admin. */
export const VARIABLES: Record<string, string> = {
  entreprise: 'Nom de l’entreprise', ville: 'Ville', pays: 'Pays, dans la langue de l’email', responsable: 'Nom du responsable',
  fonction: 'Fonction du responsable', secteur: 'Secteur d’activité', site: 'Site Internet',
};

const values = (c: Pick<Company, 'name' | 'city' | 'country' | 'contactName' | 'contactRole' | 'activity' | 'website'>, locale: 'fr' | 'en'): Record<string, string> => ({
  entreprise: c.name, ville: c.city ?? '', pays: COUNTRY_NAMES[c.country]?.[locale] ?? c.country, responsable: c.contactName ?? '',
  fonction: c.contactRole ?? '', secteur: c.activity ?? '', site: c.website?.replace(/^https?:\/\//, '') ?? '',
});

/**
 * Remplace {variable} ou {variable|texte si vide}. Une variable inconnue, ou vide sans texte de repli, est signalée :
 * l'email ne se prépare pas tant qu'elle reste.
 */
export function fill(text: string, c: Parameters<typeof values>[0], locale: 'fr' | 'en', problems: Set<string>) {
  const v = values(c, locale);
  return text.replace(/\{([a-z]+)(?:\|([^}]*))?\}/gi, (_, raw: string, fallback?: string) => {
    const name = raw.toLowerCase();
    if (!(name in v)) { problems.add(`Variable inconnue : {${raw}}`); return `{${raw}}`; }
    if (v[name]) return v[name];
    if (fallback !== undefined) return fallback;
    problems.add(`{${name}} est vide pour cette entreprise : complétez la fiche ou écrivez {${name}|texte de remplacement}`);
    return `{${name}}`;
  });
}

const FOOTER = {
  fr: { unsubscribe: 'Ne plus recevoir de message de BeCare', rccm: 'RCCM', ifu: 'IFU' },
  en: { unsubscribe: 'Stop receiving messages from BeCare', rccm: 'RCCM', ifu: 'IFU' },
};

/** Identification de BeCare (mentions légales de l'admin) et lien de désinscription, ajoutés à la fin de chaque email. */
export function footer(legal: Record<string, string>, site: string, unsubscribeUrl: string, locale: 'fr' | 'en', problems: Set<string>) {
  if (!legal['legal.name']) problems.add('Renseignez la raison sociale dans Admin › Coordonnées (mentions légales) : chaque email doit identifier BeCare');
  const t = FOOTER[locale];
  const ids = [legal['legal.rccm'] && `${t.rccm} : ${legal['legal.rccm']}`, legal['legal.ifu'] && `${t.ifu} : ${legal['legal.ifu']}`].filter(Boolean).join(' · ');
  const identity = [[legal['legal.name'], legal['legal.form']].filter(Boolean).join(', '), legal['legal.address'], ids, site].filter(Boolean);
  return ['--', ...identity, '', `${t.unsubscribe} : ${unsubscribeUrl}`].join('\n');
}

/** Fenêtre de rédaction Gmail préremplie (texte brut). « authuser » choisit le compte d'envoi quand plusieurs sont ouverts. */
export function gmailUrl(to: string, subject: string, body: string, sender?: string | null) {
  const q = new URLSearchParams({ view: 'cm', fs: '1', to, su: subject, body, ...(sender ? { authuser: sender } : {}) });
  return `https://mail.google.com/mail/?${q.toString()}`;
}

/** Réglages de la prospection : listes, compte d'envoi, limite par jour. */
export async function prospectSettings(prisma: PrismaService) {
  const rows = await prisma.setting.findMany({ where: { key: { in: Object.values(SETTINGS) } } });
  const v = (k: string) => rows.find((r) => r.key === k)?.value;
  const list = (x: unknown, d: Item[]) => (Array.isArray(x) && x.length ? (x as unknown as Item[]) : d);
  return {
    categories: list(v(SETTINGS.categories), DEFAULT_CATEGORIES),
    services: list(v(SETTINGS.services), DEFAULT_SERVICES),
    sender: typeof v(SETTINGS.sender) === 'string' ? (v(SETTINGS.sender) as string) : null,
    dailyLimit: typeof v(SETTINGS.dailyLimit) === 'number' ? (v(SETTINGS.dailyLimit) as number) : null,
  };
}
