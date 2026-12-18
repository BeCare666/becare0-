'use client';

import { useCallback, useEffect, useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import type { Dict } from '@/i18n';
import { api, type ApiError } from '@/lib/api';

/** Désinscription en deux temps : ouvrir le lien ne suffit pas, il faut confirmer (un robot qui suit les liens ne désinscrit personne). */
export function UnsubscribeView({ token, t, q }: { token: string; t: Dict['pages']['unsubscribe']; q: Dict['pages']['quote'] }) {
  const [info, setInfo] = useState<{ email: string; done: boolean } | null>(null);
  const [state, setState] = useState<'loading' | 'missing' | 'error' | 'ok'>('loading');
  const [busy, setBusy] = useState(false);
  const path = `/unsubscribe/${encodeURIComponent(token)}`;
  const load = useCallback(() => {
    setState('loading');
    api<{ email: string; done: boolean }>(path).then((d) => { setInfo(d); setState('ok'); }, (e) => setState((e as ApiError).status === 404 ? 'missing' : 'error'));
  }, [path]);
  useEffect(load, [load]);

  const confirm = async () => {
    setBusy(true);
    try { await api(path, { body: {} }); setInfo((i) => i && { ...i, done: true }); } catch { setState('error'); } finally { setBusy(false); }
  };

  return (
    <section className="max-w-2xl">
      <h1 className="font-display text-[32px] font-bold leading-tight tracking-tight sm:text-[40px]">{t.title}</h1>
      <div className="mt-6 text-[18px] leading-relaxed">
        {state === 'loading' && <p role="status" className="text-steel">{q.loading}</p>}
        {state === 'missing' && <p role="alert">{t.notFound}</p>}
        {state === 'error' && <div role="alert"><p>{q.error}</p><button type="button" onClick={load} className={buttonClass('outline', 'mt-6')}>{q.retry}</button></div>}
        {state === 'ok' && info && (info.done
          ? <p role="status">{t.done.replace('{email}', info.email)}</p>
          : <><p>{t.text.replace('{email}', info.email)}</p><button type="button" disabled={busy} onClick={() => void confirm()} className={buttonClass('dark', 'mt-8')}>{t.confirm}</button></>)}
      </div>
    </section>
  );
}
