import { guessKind } from '../rules';
import { ProviderResult, ProviderUnavailable } from './hunter';

/**
 * Anymail Finder, d'après sa documentation (anymailfinder.com/email-finder-api/docs, lue le 2026-12-18) :
 * - clé dans l'en-tête Authorization (la clé seule) ;
 * - adresses d'entreprise : POST /v5.1/find-email/company {domain | company_name, email_type: generic} ;
 *   1 crédit seulement si des adresses valides sont trouvées ; réponse email_status (valid, not_found, blacklisted), valid_emails[] ;
 * - décideur : POST /v5.1/find-email/decision-maker {decision_maker_category: [ceo], domain | company_name} ;
 *   2 crédits seulement si l'adresse est valide ; réponse valid_email, person_full_name, person_job_title ;
 * - crédits restants : GET /v5.1/account → credits_left ;
 * - erreurs : 401 unauthorized (clé), 402 upgrade_needed (crédits insuffisants), 400 bad_request ; pas de limite de fréquence ;
 * - délai conseillé : 180 secondes.
 * Décisions du 2026-12-18 : génériques d'abord, puis le dirigeant seulement (catégorie « ceo »), en dernier dans l'ordre.
 */
const API = 'https://api.anymailfinder.com/v5.1';
const TIMEOUT = 180_000;

export class Anymail {
  constructor(private key: string) {}

  private async call<T>(path: string, body?: Record<string, unknown>): Promise<T | null> {
    const res = await fetch(`${API}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { authorization: this.key, accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(TIMEOUT),
    });
    if (res.status === 401) throw new ProviderUnavailable('Anymail Finder : clé refusée, vérifiez ANYMAIL_FINDER_API_KEY', new Date(Date.now() + 86_400_000));
    if (res.status === 402) throw new ProviderUnavailable('Anymail Finder : crédits épuisés, nouvel essai demain', new Date(Date.now() + 86_400_000));
    if (!res.ok) return null;
    return (await res.json().catch(() => null)) as T | null;
  }

  /** Crédits restants (gratuit) : à zéro, le service est mis en pause sans dépenser de demande. */
  private async credits() {
    const a = await this.call<{ credits_left?: number }>('/account');
    if (typeof a?.credits_left === 'number' && a.credits_left <= 0) throw new ProviderUnavailable('Anymail Finder : plus de crédits, nouvel essai demain', new Date(Date.now() + 86_400_000));
  }

  async find(target: { domain?: string | null; company: string }): Promise<ProviderResult> {
    await this.credits();
    const by = target.domain ? { domain: target.domain } : { company_name: target.company };
    const own = (e: string, domain?: string) => { const d = e.split('@')[1] ?? ''; return !domain || d === domain || d.endsWith(`.${domain}`); };

    const g = await this.call<{ email_status?: string; valid_emails?: string[] }>('/find-email/company', { ...by, email_type: 'generic' });
    const generic = g?.email_status === 'valid' ? (g.valid_emails ?? []).map((e) => e.toLowerCase()).filter((e) => own(e, target.domain ?? undefined) && guessKind(e) === 'GENERIC') : [];
    if (generic[0]) return { domain: target.domain ?? generic[0].split('@')[1], found: { email: generic[0], kind: 'GENERIC' } };

    const d = await this.call<{ email_status?: string; valid_email?: string | null; person_full_name?: string | null; person_job_title?: string | null }>('/find-email/decision-maker', { ...by, decision_maker_category: ['ceo'] });
    const email = d?.email_status === 'valid' ? d.valid_email?.toLowerCase() ?? '' : '';
    const role = d?.person_job_title?.trim() ?? '';
    // Adresse nominative retenue seulement si la fonction est connue (décision du 2026-12-18).
    if (!email || !role || !own(email, target.domain ?? undefined)) return target.domain ? { domain: target.domain } : {};
    return { domain: target.domain ?? email.split('@')[1], found: { email, kind: 'NAMED', contactName: d?.person_full_name?.trim() || undefined, contactRole: role.slice(0, 120) } };
  }
}
