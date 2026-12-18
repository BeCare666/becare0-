import { guessKind } from '../rules';
import { ProviderResult, ProviderUnavailable } from './hunter';

/**
 * Snov.io, d'après sa documentation (snov.io/api, lue le 2026-12-18) :
 * - jeton : POST /v1/oauth/access_token (grant_type=client_credentials, client_id, client_secret), valable expires_in secondes ;
 * - site à partir du nom : POST /v2/company-domain-by-name/start (names[], 10 au plus), puis GET /v2/company-domain-by-name/result?task_hash=… ;
 *   1 crédit par domaine trouvé ;
 * - adresses génériques d'un domaine : POST /v2/domain-search/generic-contacts/start (domain), puis GET …/result/{task_hash} ;
 *   1 crédit par demande unique ;
 * - statut des résultats : completed ou in_progress ; not_enough_credits quand le compte n'a plus de crédits ;
 * - 60 demandes par minute.
 * Snov.io ne donne pas la fonction des personnes : seules les adresses génériques sont retenues (décision du 2026-12-18).
 * Pas de compteur de crédits lisible dans la documentation consultée : un manque de crédits met le service en pause 24 heures.
 */
const API = 'https://api.snov.io';
const POLLS = 10;
const WAIT = 2_000;

export class Snov {
  private token: { value: string; until: number } | null = null;
  constructor(private id: string, private secret: string, private wait = WAIT) {}

  private async auth() {
    if (this.token && this.token.until > Date.now() + 60_000) return this.token.value;
    const res = await fetch(`${API}/v1/oauth/access_token`, {
      method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'client_credentials', client_id: this.id, client_secret: this.secret }), signal: AbortSignal.timeout(20_000),
    });
    const j = (await res.json().catch(() => null)) as { access_token?: string; expires_in?: number } | null;
    if (!res.ok || !j?.access_token) throw new ProviderUnavailable('Snov.io : identifiants refusés, vérifiez SNOV_CLIENT_ID et SNOV_CLIENT_SECRET', new Date(Date.now() + 86_400_000));
    this.token = { value: j.access_token, until: Date.now() + (j.expires_in ?? 3600) * 1000 };
    return this.token.value;
  }

  private check(res: Response) {
    if (res.status === 401 || res.status === 403) { this.token = null; throw new ProviderUnavailable('Snov.io : accès refusé (clé ou plan), nouvel essai demain', new Date(Date.now() + 86_400_000)); }
    if (res.status === 429) throw new ProviderUnavailable('Snov.io : trop de demandes, reprise dans une heure', new Date(Date.now() + 3_600_000));
  }

  /** Lance une tâche puis lit son résultat jusqu'à ce qu'il soit prêt. */
  private async task(start: string, form: URLSearchParams, result: (hash: string) => string) {
    const token = await this.auth();
    const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' };
    const res = await fetch(`${API}${start}`, { method: 'POST', headers, body: form, signal: AbortSignal.timeout(20_000) });
    this.check(res);
    if (!res.ok) return null;
    const s = (await res.json().catch(() => null)) as { data?: { task_hash?: string }; meta?: { task_hash?: string }; links?: { result?: string } } | null;
    const hash = s?.data?.task_hash ?? s?.meta?.task_hash;
    const url = s?.links?.result ?? (hash ? `${API}${result(hash)}` : null);
    if (!url) return null;
    for (let i = 0; i < POLLS; i++) {
      if (i) await new Promise((r) => setTimeout(r, this.wait));
      const r = await fetch(url, { headers: { authorization: `Bearer ${token}`, accept: 'application/json' }, signal: AbortSignal.timeout(20_000) });
      this.check(r);
      if (!r.ok) return null;
      const j = (await r.json().catch(() => null)) as { status?: string; data?: unknown } | null;
      if (j?.status === 'not_enough_credits') throw new ProviderUnavailable('Snov.io : crédits épuisés, nouvel essai demain', new Date(Date.now() + 86_400_000));
      if (j?.status === 'completed') return j.data;
      if (j?.status !== 'in_progress' && j?.status !== 'in progress') return null;
    }
    return null;
  }

  async find(target: { domain?: string | null; company: string }): Promise<ProviderResult> {
    let domain = target.domain ?? undefined;
    if (!domain) {
      const data = (await this.task('/v2/company-domain-by-name/start', new URLSearchParams([['names[]', target.company]]), (h) => `/v2/company-domain-by-name/result?task_hash=${encodeURIComponent(h)}`)) as { result?: { domain?: string } }[] | null;
      domain = data?.[0]?.result?.domain?.toLowerCase().replace(/^www\./, '') || undefined;
      if (!domain) return {};
    }
    const data = (await this.task('/v2/domain-search/generic-contacts/start', new URLSearchParams({ domain }), (h) => `/v2/domain-search/generic-contacts/result/${encodeURIComponent(h)}`)) as { email?: string }[] | null;
    const email = (data ?? []).map((x) => x.email?.toLowerCase() ?? '').find((e) => {
      const d = e.split('@')[1] ?? '';
      return (d === domain || d.endsWith(`.${domain}`)) && guessKind(e) === 'GENERIC';
    });
    return { domain, ...(email ? { found: { email, kind: 'GENERIC' as const } } : {}) };
  }
}
