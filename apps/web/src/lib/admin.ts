/** Vocabulaire et formats de l'administration. */
export const STATUSES = { NEW: 'Nouveau', CONTACTED: 'Contacté', QUALIFIED: 'Qualifié', PROPOSAL: 'Devis envoyé', WON: 'Gagné', LOST: 'Perdu' } as const;
export type Status = keyof typeof STATUSES;
export const SOURCES: Record<string, string> = { DIAGNOSTIC: 'Diagnostic', DIAGNOSTIC_APPROFONDI: 'Diagnostic approfondi', RENDEZ_VOUS: 'Rendez-vous', CONTACT: 'Contact', MANUEL: 'Ajout manuel', PROSPECTION: 'Prospection', PROGRAMME: 'Programme BeCare' };
export const APPLICATIONS = { PENDING: 'À étudier', ACCEPTED: 'Acceptée', REFUSED: 'Refusée' } as const;
export type ApplicationStatus = keyof typeof APPLICATIONS;
export const APPOINTMENTS = { REQUESTED: 'À confirmer', CONFIRMED: 'Confirmé', DONE: 'Terminé', CANCELLED: 'Annulé' } as const;
export type AppointmentStatus = keyof typeof APPOINTMENTS;

export interface Campaign { utm_source?: string; utm_medium?: string; utm_campaign?: string; utm_content?: string; utm_term?: string }
export interface LeadRow {
  id: string; name: string; email: string; phone: string | null; company: string | null; sector: string | null; source: string; status: Status; createdAt: string;
  campaign: Campaign | null; owner: { id: string; firstName: string } | null; diagnostics: { score: number }[]; tasks: { dueAt: string }[];
}
export interface Paged<T> { items: T[]; total: number }
export interface Slot { id: string; startsAt: string; endsAt: string }

const fmt = (o: Intl.DateTimeFormatOptions) => { const f = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Porto-Novo', ...o }); return (iso: string) => f.format(new Date(iso)); };
export const day = fmt({ day: 'numeric', month: 'short', year: 'numeric' });
export const longDay = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
export const hour = fmt({ hour: '2-digit', minute: '2-digit' });
export const dayTime = fmt({ weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
/** Le Bénin est à UTC+1 toute l'année. */
export const beninIso = (date: string, time: string) => new Date(`${date}T${time}:00+01:00`).toISOString();
export const beninDay = (d: Date | string | number = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Porto-Novo' }).format(new Date(d));
export const campaignName = (c: Campaign | null) => (c ? [c.utm_source, c.utm_campaign].filter(Boolean).join(' · ') || 'Campagne sans nom' : '');
/** « 06 01 02 03 04 » ou « +229 … » → lien WhatsApp. Sans indicatif, le numéro est supposé béninois. */
export const whatsapp = (phone: string) => { const n = phone.replace(/\D/g, ''); return `https://wa.me/${phone.trim().startsWith('+') ? n : n.startsWith('00') ? n.slice(2) : n.startsWith('229') ? n : `229${n}`}`; };

/** Étapes d'un projet suivi par le client. */
export const STEP_STATUSES = { TODO: 'À venir', DOING: 'En cours', REVIEW: 'À valider par le client', DONE: 'Terminée' } as const;

/** Devis, paiements, diagnostics approfondis. Montants en FCFA. */
export const QUOTE_STATUSES = { DRAFT: 'Brouillon', SENT: 'Envoyé', ACCEPTED: 'Accepté', PAID: 'Payé', CANCELLED: 'Annulé' } as const;
export type QuoteStatus = keyof typeof QUOTE_STATUSES;
export const PAYMENT_STATUSES = { PENDING: 'En attente', SUCCEEDED: 'Reçu', FAILED: 'Échoué' } as const;
export type PaymentStatus = keyof typeof PAYMENT_STATUSES;
export const METHODS = { FEEXPAY: 'FeexPay', TRANSFER: 'Virement', CASH: 'Espèces' } as const;
export type Method = keyof typeof METHODS;
export const DEEP_STATUSES = { PENDING_PAYMENT: 'Paiement attendu', PAID: 'Payé, à réaliser', DONE: 'Réalisé', CANCELLED: 'Annulé' } as const;
export type DeepStatus = keyof typeof DEEP_STATUSES;
export const money = (n: number) => `${new Intl.NumberFormat('fr-FR').format(n)}\u00a0FCFA`;
/** Lien public dans la langue du client (le site anglais est sous /en). */
export const publicLink = (path: string, locale = 'fr') => `${locale === 'en' ? '/en' : ''}${path}`;

// ---------- Prospection (étape 7)
/** Les 10 étapes du suivi commercial, dans l'ordre de la présentation BeCare. */
export const COMPANY_STATUSES = {
  IDENTIFIED: 'Prospect identifié', VERIFIED: 'Contact vérifié', PREPARED: 'Email préparé', SENT: 'Email envoyé', REPLIED: 'Réponse reçue',
  FOLLOW_UP: 'Relance à effectuer', MEETING: 'Rendez-vous obtenu', PROPOSAL: 'Proposition commerciale envoyée', SIGNED: 'Client signé', NOT_INTERESTED: 'Prospect non intéressé',
} as const;
export type CompanyStatus = keyof typeof COMPANY_STATUSES;
export const COUNTRIES = { FR: 'France', BE: 'Belgique', CA: 'Canada' } as const;
export type Country = keyof typeof COUNTRIES;
export const EMAIL_CHECKS = { UNCHECKED: 'Non vérifiée', VALID: 'Valide', INVALID: 'Invalide', NO_MX: 'Ne reçoit pas d’emails', UNKNOWN: 'À revérifier' } as const;
export type EmailCheck = keyof typeof EMAIL_CHECKS;
export const EMAIL_KINDS = { GENERIC: 'Générique (contact@, info@…)', NAMED: 'Nominative (une personne)' } as const;
export interface LegalBasis { key: string; country: Country; label: string; kinds: ('GENERIC' | 'NAMED')[]; needsSourceUrl: boolean; needsNote: boolean }
