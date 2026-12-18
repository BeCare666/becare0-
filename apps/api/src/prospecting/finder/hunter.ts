/**
 * Hunter (hunter.io), conditions vérifiées le 2026-12-18 : 50 crédits par mois sur le plan gratuit,
 * 1 crédit par adresse trouvée (rien si aucune), 10 résultats au plus par recherche sur le plan gratuit,
 * 15 demandes par seconde. La clé reste dans les variables d'environnement (HUNTER_API_KEY).
 */
const API = 'https://api.hunter.io/v2';

export interface ProviderEmail { email: string; kind: 'GENERIC' | 'NAMED'; contactName?: string; contactRole?: string; page?: string }
export interface ProviderResult { domain?: string; found?: ProviderEmail }
/** Le service ne peut plus servir pour l'instant : crédits épuisés, clé refusée… « until » : date de reprise. */
export class ProviderUnavailable extends Error { constructor(message: string, public until: Date) { super(message); } }

interface Email { value: string; type: 'generic' | 'personal'; first_name?: string | null; last_name?: string | null; position?: string | null; sources?: { uri?: string }[] }

export class Hunter {
  constructor(private key: string) {}

  private async call(params: Record<string, string>) {
    const res = await fetch(`${API}/domain-search?${new URLSearchParams({ ...params, limit: '1' })}`, { headers: { 'X-API-KEY': this.key }, signal: AbortSignal.timeout(20_000) });
    if (res.status === 429) throw new ProviderUnavailable('Hunter : crédits du mois épuisés', await this.resetDate());
    if (res.status === 401) throw new ProviderUnavailable('Hunter : clé refusée, vérifiez HUNTER_API_KEY', new Date(Date.now() + 86_400_000));
    if (res.status === 403) throw new ProviderUnavailable('Hunter : trop de demandes, reprise dans une heure', new Date(Date.now() + 3_600_000));
    if (!res.ok) return null; // entreprise inconnue ou paramètre refusé : on passe au service suivant
    return ((await res.json()) as { data?: { domain?: string | null; emails?: Email[] } }).data ?? null;
  }

  /** Date de remise à zéro des crédits (appel gratuit) ; à défaut, nouvel essai le lendemain. */
  private async resetDate() {
    try {
      const res = await fetch(`${API}/account`, { headers: { 'X-API-KEY': this.key }, signal: AbortSignal.timeout(10_000) });
      const d = ((await res.json()) as { data?: { reset_date?: string } }).data;
      const at = d?.reset_date ? new Date(`${d.reset_date}T00:00:00Z`) : null;
      if (at && !Number.isNaN(at.getTime()) && at.getTime() > Date.now()) return at;
    } catch { /* compte illisible */ }
    return new Date(Date.now() + 86_400_000);
  }

  /** Adresse générique d'abord ; sinon une adresse nominative dont la fonction est connue. */
  async find(target: { domain?: string | null; company: string }): Promise<ProviderResult> {
    const by: Record<string, string> = target.domain ? { domain: target.domain } : { company: target.company };
    const generic = await this.call({ ...by, type: 'generic' });
    const domain = generic?.domain ?? undefined;
    const g = generic?.emails?.[0];
    if (g?.value) return { domain, found: { email: g.value.toLowerCase(), kind: 'GENERIC', page: g.sources?.[0]?.uri } };
    const personal = await this.call({ ...(domain ? { domain } : by), type: 'personal', required_field: 'position' });
    const p = personal?.emails?.[0];
    if (p?.value && p.position) {
      const name = [p.first_name, p.last_name].filter(Boolean).join(' ');
      return { domain: domain ?? personal?.domain ?? undefined, found: { email: p.value.toLowerCase(), kind: 'NAMED', contactName: name || undefined, contactRole: p.position.slice(0, 120), page: p.sources?.[0]?.uri } };
    }
    return { domain: domain ?? personal?.domain ?? undefined };
  }
}
