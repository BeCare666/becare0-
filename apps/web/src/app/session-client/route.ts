import { NextResponse, type NextRequest } from 'next/server';
import { API_URL } from '@/lib/api';
import { SITE_URL } from '@/lib/seo';

/**
 * Session de l'espace client. L'API est sur un autre domaine : son cookie serait bloqué par Safari.
 * Le site garde donc la session dans son propre cookie, illisible par la page, et ne donne au navigateur qu'un jeton de 15 minutes.
 */
const COOKIE = 'becare_client';
const options = { httpOnly: true, sameSite: 'lax', secure: SITE_URL.startsWith('https://'), path: '/session-client' } as const;

const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const forget = (res: NextResponse) => { res.cookies.set(COOKIE, '', { ...options, maxAge: 0 }); return res; };
/** Un autre site ne peut ni ouvrir ni fermer une session à la place du visiteur. */
const foreign = (req: NextRequest) => {
  const origin = req.headers.get('origin');
  try { return !origin || new URL(origin).host !== (req.headers.get('x-forwarded-host') ?? req.headers.get('host')); } catch { return true; }
};
const ask = (path: string, init: { body?: object; session?: string }) =>
  fetch(`${API_URL}/client/${path}`, {
    method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(50_000),
    headers: { 'content-type': 'application/json', ...(init.session ? { authorization: `Bearer ${init.session}` } : {}) },
    body: JSON.stringify(init.body ?? {}),
  }).catch(() => null);

/** Lien de connexion → session. */
export async function POST(req: NextRequest) {
  if (foreign(req)) return reply({}, 403);
  const { token } = (await req.json().catch(() => ({}))) as { token?: unknown };
  if (typeof token !== 'string') return reply({}, 400);
  const r = await ask('session', { body: { token } });
  if (!r?.ok) return reply({}, r && r.status < 500 ? 401 : 503);
  const { session, maxAge } = (await r.json()) as { session: string; maxAge: number };
  const res = reply({ ok: true });
  res.cookies.set(COOKIE, session, { ...options, maxAge });
  return res;
}

/** Jeton d'accès pour la page ouverte, ou null si personne n'est connecté. */
export async function GET(req: NextRequest) {
  const session = req.cookies.get(COOKIE)?.value;
  if (!session) return reply({ token: null });
  const r = await ask('access', { session });
  if (r?.ok) return reply({ token: ((await r.json()) as { token: string }).token });
  // Session refusée : oubliée. API injoignable : gardée, le client réessaiera.
  return r?.status === 401 ? forget(reply({ token: null })) : reply({}, 503);
}

export async function DELETE(req: NextRequest) {
  if (foreign(req)) return reply({}, 403);
  const session = req.cookies.get(COOKIE)?.value;
  if (session) await ask('logout', { session });
  return forget(reply({ ok: true }));
}
