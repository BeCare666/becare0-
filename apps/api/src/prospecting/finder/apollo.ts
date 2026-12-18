import { ProviderResult, ProviderUnavailable } from './hunter';

/**
 * Apollo, d'après sa documentation (docs.apollo.io, lue le 2026-12-18) ; clé dans l'en-tête x-api-key :
 * - site à partir du nom : GET /organizations/enrich?name=… → organization.primary_domain ; 1 crédit ;
 * - personnes de l'entreprise : POST /mixed_people/api_search (q_organization_domains_list[]) ; 0 crédit, sans email ;
 * - adresse professionnelle d'une personne : POST /people/match?id=… → person.email, person.email_status ; 1 crédit ;
 * - erreurs : 401 clé invalide, 403 accès API non compris dans le plan, 429 limite de fréquence (en-tête retry-after).
 * Apollo donne des adresses nominatives : seules celles dont la fonction est connue sont retenues (décision du 2026-12-18).
 * Pas de compteur de crédits lisible par l'API : un refus pour crédits met le service en pause 24 heures.
 */
const API = 'https://api.apollo.io/api/v1';

interface Person { id?: string; first_name?: string | null; last_name?: string | null; name?: string | null; title?: string | null; email?: string | null; email_status?: string | null }

export class Apollo {
  constructor(private key: string) {}

  private async call<T>(method: 'GET' | 'POST', path: string, params: [string, string][]): Promise<T | null> {
    const res = await fetch(`${API}${path}?${new URLSearchParams(params)}`, {
      method, headers: { 'x-api-key': this.key, accept: 'application/json', 'content-type': 'application/json', 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(20_000),
    });
    if (res.status === 401) throw new ProviderUnavailable('Apollo : clé refusée, vérifiez APOLLO_API_KEY', new Date(Date.now() + 86_400_000));
    if (res.status === 403) {
      const j = (await res.json().catch(() => null)) as { error?: string; message?: string } | null;
      throw new ProviderUnavailable(`Apollo : accès refusé (${j?.message ?? j?.error ?? 'plan ou compte'}), nouvel essai dans 7 jours`, new Date(Date.now() + 7 * 86_400_000));
    }
    if (res.status === 429) {
      const after = Number(res.headers.get('retry-after'));
      throw new ProviderUnavailable('Apollo : limite de demandes atteinte', new Date(Date.now() + (after > 0 ? after * 1000 : 3_600_000)));
    }
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      if (/credit/i.test(text)) throw new ProviderUnavailable('Apollo : crédits épuisés, nouvel essai demain', new Date(Date.now() + 86_400_000));
      return null;
    }
    return (await res.json().catch(() => null)) as T | null;
  }

  async find(target: { domain?: string | null; company: string }): Promise<ProviderResult> {
    let domain = target.domain ?? undefined;
    if (!domain) {
      const org = await this.call<{ organization?: { primary_domain?: string | null } }>('GET', '/organizations/enrich', [['name', target.company]]);
      domain = org?.organization?.primary_domain?.toLowerCase().replace(/^www\./, '') || undefined;
      if (!domain) return {};
    }
    const search = await this.call<{ people?: Person[] }>('POST', '/mixed_people/api_search', [['q_organization_domains_list[]', domain], ['page', '1'], ['per_page', '10']]);
    const person = (search?.people ?? []).find((p) => p.id && p.title);
    if (!person) return { domain };
    const match = await this.call<{ person?: Person }>('POST', '/people/match', [['id', person.id!]]);
    const p = match?.person;
    const email = p?.email?.toLowerCase() ?? '';
    const d = email.split('@')[1] ?? '';
    // Adresse du domaine de l'entreprise seulement (pas d'adresse personnelle ni d'adresse masquée).
    if (!email || !(d === domain || d.endsWith(`.${domain}`)) || p?.email_status === 'unavailable') return { domain };
    const name = (p?.name || [p?.first_name, p?.last_name].filter(Boolean).join(' ')).trim();
    const role = (p?.title || person.title || '').slice(0, 120);
    return { domain, found: { email, kind: 'NAMED', contactName: name || undefined, contactRole: role } };
  }
}
