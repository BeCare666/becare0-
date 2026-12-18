'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, type ApiError } from './api';

export interface User { id: string; email: string; firstName: string; lastName: string | null; avatarUrl: string | null; role: 'ADMIN' | 'EDITOR' }
interface Session { token: string; user: User }
interface AuthState {
  user: User | null;
  /** Appel authentifié. Session expirée (PC en veille) : renouvelée une fois, puis l'appel est refait. */
  call: <T>(path: string, opts?: { method?: string; body?: unknown }) => Promise<T>;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

/** Le jeton d'accès (15 min) reste en mémoire ; le renouvellement passe par un cookie httpOnly illisible par la page. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const pending = useRef<Promise<Session | null> | null>(null);
  const token = useRef<string | null>(null);
  const keep = useCallback((s: Session | null) => { token.current = s?.token ?? null; setSession(s); return s; }, []);

  const renew = useCallback(() => {
    pending.current ??= api<Session>('/auth/refresh', { body: {} })
      .then(keep, (e: ApiError) => (e.status === 401 ? keep(null) : null))
      .finally(() => { pending.current = null; });
    return pending.current;
  }, [keep]);

  const call = useCallback(async <T,>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> => {
    try {
      return await api<T>(path, { ...opts, token: token.current });
    } catch (e) {
      if ((e as ApiError).status !== 401) throw e;
      const fresh = await renew();
      if (!fresh) throw e;
      return api<T>(path, { ...opts, token: fresh.token });
    }
  }, [renew]);

  useEffect(() => {
    void renew().finally(() => setReady(true));
    const t = setInterval(() => void renew(), 12 * 60_000);
    return () => clearInterval(t);
  }, [renew]);

  const value = useMemo<AuthState>(() => ({
    user: session?.user ?? null, call, ready,
    login: async (email, password) => { keep(await api<Session>('/auth/login', { body: { email, password } })); },
    logout: async () => { await api('/auth/logout', { body: {} }); keep(null); },
  }), [session, ready, call, keep]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth hors AuthProvider');
  return v;
}
