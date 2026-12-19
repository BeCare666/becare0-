import { api, ApiError, type ApiOptions } from './api';

/** Session du client : le jeton d'accès reste en mémoire, la session dans un cookie que la page ne peut pas lire. */
let token: string | null = null;
let pending: Promise<string | null> | null = null;

async function site<T>(method: string, body?: object): Promise<T> {
  const res = await fetch('/session-client', { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).catch(() => null);
  if (!res?.ok) throw new ApiError(res?.status ?? 0, '');
  return (await res.json()) as T;
}
function renew() {
  pending ??= site<{ token: string | null }>('GET').then((r) => (token = r.token)).finally(() => { pending = null; });
  return pending;
}

/** Appel au nom du client. 401 : personne n'est connecté, la page propose la connexion. */
export async function clientCall<T>(path: string, opts: ApiOptions = {}): Promise<T> {
  const had = token;
  const current = had ?? (await renew());
  if (!current) throw new ApiError(401, '');
  try {
    return await api<T>(`/client${path}`, { ...opts, token: current });
  } catch (e) {
    if ((e as ApiError).status !== 401 || !had) throw e;
    const fresh = await renew();
    if (!fresh) throw e;
    return api<T>(`/client${path}`, { ...opts, token: fresh });
  }
}
export const openSession = async (link: string) => { await site('POST', { token: link }); token = null; };
export const closeSession = async () => { await site('DELETE'); token = null; };
