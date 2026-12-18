'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from './auth';

/** Lecture authentifiée. Les données précédentes restent affichées pendant un rechargement ou un changement de filtre. */
export function useApi<T>(path: string) {
  const { call } = useAuth();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const last = useRef(0);
  const reload = useCallback(async () => {
    const n = ++last.current;
    setLoading(true);
    try {
      const d = await call<T>(path);
      if (n === last.current) { setData(d); setError(''); }
    } catch (e) {
      if (n === last.current) setError((e as Error).message);
    } finally {
      if (n === last.current) setLoading(false);
    }
  }, [call, path]);
  useEffect(() => { void reload(); }, [reload]);
  return { data, setData, error, loading, reload };
}
