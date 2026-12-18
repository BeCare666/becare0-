'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import type { Dict } from '@/i18n';
import { api, type ApiError } from '@/lib/api';
import { payOnline } from '@/lib/feexpay';
import { fcfa, fill } from '@/lib/money';
import { useSite } from '@/lib/site-context';
import { ConsentAndError, MessageField, PersonFields, useSubmit, type FormText } from './form-parts';
import { ReceiptList, usePay, type Receipt } from './quote-view';

type Deep = Dict['pages']['deep'];
type Q = Dict['pages']['quote'];

/** Commande : coordonnées, puis paiement en ligne, puis page de suivi (où le paiement peut être repris). */
export function DeepOrderForm({ t, f, q }: { t: Deep; f: FormText; q: Q }) {
  const { href } = useSite();
  const router = useRouter();
  const [paying, setPaying] = useState(false);
  const { busy, error, submit } = useSubmit<{ token: string }>('/deep-diagnostic', f, async ({ token }) => {
    setPaying(true);
    // Paiement refusé, abandonné ou indisponible : la page de suivi l'indique et permet de recommencer.
    await payOnline(`/deep-diagnostic/order/${token}/checkout`, token).catch(() => undefined);
    router.push(href(`/diagnostic-approfondi/suivi/${token}`));
  });
  return (
    <form method="post" className="space-y-6" onSubmit={(e) => { e.preventDefault(); void submit(e.currentTarget); }}>
      <PersonFields t={f} />
      <MessageField t={f} label={t.message} hint={t.hint} max={3000} />
      <ConsentAndError t={f} error={error} />
      <button disabled={busy || paying} className={buttonClass('primary', 'w-full sm:w-auto')}>{busy ? f.sending : paying ? q.paying : t.submit}</button>
    </form>
  );
}

interface Order { status: 'PENDING_PAYMENT' | 'PAID' | 'DONE' | 'CANCELLED'; amount: number; client: { name: string }; payments: Receipt[]; online: boolean }

export function DeepOrderView({ token, t, q }: { token: string; t: Deep; q: Q }) {
  const { lang } = useSite();
  const [o, setO] = useState<Order | null>(null);
  const [state, setState] = useState<'loading' | 'missing' | 'error' | 'ok'>('loading');
  const load = useCallback(async () => {
    try {
      const d = await api<Order>(`/deep-diagnostic/order/${token}`);
      setO(d);
      setState('ok');
      return d.payments.length;
    } catch (e) {
      setState((e as ApiError).status === 404 ? 'missing' : 'error');
      return null;
    }
  }, [token]);
  useEffect(() => { void load(); }, [load]);
  const { busy, message, pay } = usePay(`/deep-diagnostic/order/${token}/checkout`, token, load, q);

  if (state === 'loading') return <p role="status" className="text-[17px] text-steel">{q.loading}</p>;
  if (state !== 'ok' || !o) return <div role="alert" className="max-w-xl text-[18px] leading-relaxed">{state === 'missing' ? t.notFound : q.error}{state === 'error' && <button type="button" onClick={() => void load()} className={buttonClass('outline', 'mt-6 flex')}>{q.retry}</button>}</div>;

  const title = { PENDING_PAYMENT: t.pending, PAID: t.paidTitle, DONE: t.doneTitle, CANCELLED: t.cancelledTitle }[o.status];
  return (
    <div className="max-w-2xl space-y-10">
      <div className="rounded-2xl bg-fog p-8">
        <p className="text-[15px] text-steel">{t.orderTitle} · {o.client.name}</p>
        <h2 className="mt-1 text-[28px] font-bold tracking-tight">{title}</h2>
        <p className="mt-2 text-[18px] font-semibold tabular-nums">{fcfa(o.amount, lang)}</p>
        {o.status === 'PAID' && <p className="mt-3 text-[17px] leading-relaxed text-steel">{t.paidText}</p>}
        {o.status === 'PENDING_PAYMENT' && (o.online
          ? <button type="button" disabled={busy} onClick={() => void pay(o.payments.length)} className={buttonClass('primary', 'mt-6 w-full sm:w-auto')}>{busy ? q.paying : fill(t.pay, fcfa(o.amount, lang))}</button>
          : <p className="mt-3 text-[17px] leading-relaxed">{q.unavailable}</p>)}
        {o.status === 'PENDING_PAYMENT' && o.online && <p className="mt-3 text-[14.5px] leading-relaxed text-steel">{q.onlineNote}</p>}
        <p role="alert" className={message ? 'mt-4 rounded-xl bg-flame/15 px-4 py-3 text-[16px] font-medium' : 'sr-only'}>{message}</p>
      </div>
      <ReceiptList items={o.payments} title={q.receipts} more={q.receipt} />
      <p className="text-[14.5px] text-steel">{q.private}</p>
    </div>
  );
}
