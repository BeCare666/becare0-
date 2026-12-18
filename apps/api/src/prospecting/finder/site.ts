import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { guessKind } from '../rules';
import { USER_AGENT } from './registry-fr';

/**
 * Recherche d'une adresse générique sur le site public de l'entreprise (décision du 2026-12-18) :
 * page d'accueil puis quelques pages de contact ou de mentions légales du même site, en respectant robots.txt.
 * Seules les adresses génériques du domaine de l'entreprise sont retenues (pas celles de l'hébergeur ou d'un prestataire).
 */
const MAX_PAGES = 5;
const MAX_BYTES = 1_500_000;
const LINK = /contact|mentions|legal|l%C3%A9gal|légal|a-propos|apropos|about|qui-sommes|nous-contacter|impressum/i;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,24}/gi;

/** Refuse les adresses internes (sécurité : le domaine peut venir d'un service extérieur). */
function privateIp(ip: string) {
  if (ip.includes(':')) return ip === '::1' || /^f[cd]/i.test(ip) || /^fe80/i.test(ip) || ip.startsWith('::ffff:127.');
  const [a, b] = ip.split('.').map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}
async function safeHost(host: string) {
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host) || isIP(host)) return false;
  try { return (await lookup(host, { all: true })).every((a) => !privateIp(a.address)); } catch { return false; }
}

async function get(url: string): Promise<{ url: string; text: string } | null> {
  try {
    const res = await fetch(url, { headers: { 'user-agent': USER_AGENT, accept: 'text/html,text/plain' }, redirect: 'follow', signal: AbortSignal.timeout(8_000) });
    if (!res.ok || !res.body) return null;
    const type = res.headers.get('content-type') ?? '';
    if (!/text\/(html|plain)/.test(type)) return null;
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_BYTES) { await reader.cancel(); break; }
      chunks.push(value);
    }
    return { url: res.url || url, text: Buffer.concat(chunks).toString('utf8') };
  } catch { return null; }
}

/** Règles « Disallow » de robots.txt pour tous les robots (*) : un chemin interdit n'est pas lu. */
export function disallowed(robots: string): string[] {
  const rules: string[] = [];
  let agents: string[] = [];
  let lastWasAgent = false;
  for (const raw of robots.split(/\r?\n/)) {
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(raw.replace(/#.*/, '').trim());
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === 'user-agent') { if (!lastWasAgent) agents = []; agents.push(value); lastWasAgent = true; continue; }
    lastWasAgent = false;
    if (key === 'disallow' && value && agents.some((a) => a === '*' || /becare/i.test(a))) rules.push(value);
  }
  return rules;
}

export interface SiteResult { email: string; page: string }

export async function findOnSite(domain: string): Promise<SiteResult | null> {
  const host = domain.toLowerCase().replace(/^www\./, '');
  if (!(await safeHost(host))) return null;
  const home = (await get(`https://${host}/`)) ?? (await get(`https://www.${host}/`));
  if (!home) return null;
  const origin = new URL(home.url).origin;
  if (!(await safeHost(new URL(home.url).hostname))) return null;
  const robots = await get(`${origin}/robots.txt`);
  const blocked = robots ? disallowed(robots.text) : [];
  const allowed = (path: string) => !blocked.some((rule) => path.startsWith(rule) || rule === '/');
  if (!allowed('/')) return null;

  const pages = [home];
  const links = new Set<string>();
  for (const m of home.text.matchAll(/href\s*=\s*["']([^"'#]+)["']/gi)) {
    try {
      const u = new URL(m[1], home.url);
      if (u.origin === origin && LINK.test(u.pathname) && allowed(u.pathname)) links.add(u.href.split('#')[0]);
    } catch { /* lien illisible */ }
  }
  for (const link of [...links].slice(0, MAX_PAGES - 1)) { const p = await get(link); if (p) pages.push(p); }

  for (const p of pages) {
    const text = p.text.replace(/&#64;|&#x40;/gi, '@').replace(/%40/g, '@');
    const emails = [...new Set((text.match(EMAIL) ?? []).map((e) => e.toLowerCase()))];
    const ok = emails.find((e) => {
      const d = e.split('@')[1];
      return (d === host || d.endsWith(`.${host}`)) && !/\.(png|jpe?g|gif|webp|svg)$/.test(e) && guessKind(e) === 'GENERIC';
    });
    if (ok) return { email: ok, page: p.url };
  }
  return null;
}
