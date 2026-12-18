import { Resolver } from 'node:dns/promises';

/** Serveurs DNS du système, sauf si DNS_SERVERS en désigne d'autres (adresses séparées par des virgules). */
let resolver: Resolver | null = null;
function dns() {
  if (!resolver) {
    resolver = new Resolver({ timeout: 4000, tries: 2 });
    const own = process.env.DNS_SERVERS?.split(',').map((s) => s.trim()).filter(Boolean);
    if (own?.length) resolver.setServers(own);
  }
  return resolver;
}

const SYNTAX = /^[^\s@"<>()[\],;:]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
type Result = 'VALID' | 'INVALID' | 'NO_MX' | 'UNKNOWN';

const withTimeout = <T>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(Object.assign(new Error('délai dépassé'), { code: 'ETIMEOUT' })), ms))]);

/**
 * Vérification technique, sans service extérieur : syntaxe, puis serveur de messagerie déclaré pour le domaine.
 * Elle ne prouve pas que la boîte existe ; elle écarte les adresses manifestement invalides.
 */
export async function checkEmail(email: string): Promise<{ result: Result; detail: string }> {
  if (!SYNTAX.test(email)) return { result: 'INVALID', detail: 'Adresse mal écrite' };
  const domain = email.split('@')[1].toLowerCase();
  try {
    const mx = (await withTimeout(dns().resolveMx(domain), 10_000)).filter((r) => r.exchange && r.exchange !== '.');
    return mx.length ? { result: 'VALID', detail: `Serveur de messagerie trouvé (${mx.sort((a, b) => a.priority - b.priority)[0].exchange})` } : { result: 'NO_MX', detail: 'Le domaine refuse les emails' };
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === 'ENOTFOUND' || code === 'ENODATA') return { result: code === 'ENOTFOUND' ? 'INVALID' : 'NO_MX', detail: code === 'ENOTFOUND' ? 'Ce domaine n’existe pas' : 'Aucun serveur de messagerie pour ce domaine' };
    return { result: 'UNKNOWN', detail: 'Vérification impossible pour l’instant, réessayez plus tard' };
  }
}
