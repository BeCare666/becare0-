export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export class ApiError extends Error {
  /** data : réponse complète du serveur (par exemple l'identifiant d'un doublon). */
  constructor(public status: number, message: string, public data?: Record<string, unknown>) { super(message); }
}

/** `body` : objet envoyé en JSON, ou FormData pour des fichiers. `blob` : la réponse est un fichier. */
export interface ApiOptions { method?: string; body?: unknown; blob?: boolean }

/** Appel depuis le navigateur. Le cookie de renouvellement voyage avec « credentials ». */
export async function api<T>(path: string, opts: ApiOptions & { token?: string | null } = {}): Promise<T> {
  const form = opts.body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: opts.method ?? (opts.body === undefined ? 'GET' : 'POST'),
      credentials: 'include',
      headers: { ...(form ? {} : { 'content-type': 'application/json' }), ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}) },
      body: form ? (opts.body as FormData) : opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
  } catch {
    throw new ApiError(0, 'Connexion au serveur impossible. Vérifiez votre connexion internet puis réessayez.');
  }
  if (opts.blob && res.ok) return (await res.blob()) as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 429) throw new ApiError(429, 'Trop de tentatives. Patientez une minute puis réessayez.');
    const m = Array.isArray(data?.message) ? data.message[0] : data?.message;
    throw new ApiError(res.status, m || 'Une erreur est survenue. Réessayez.', data);
  }
  return data as T;
}
