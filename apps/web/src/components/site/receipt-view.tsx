'use client';

import { useCallback, useEffect, useState } from 'react';
import { Logo } from '@/components/brand/logo';
import { buttonClass } from '@/components/ui/button';
import type { Dict } from '@/i18n';
import { api, type ApiError } from '@/lib/api';
import { fcfa, longDate } from '@/lib/money';
import { useSite } from '@/lib/site-context';
import { PrintButton } from './print-button';

interface Receipt {
  receiptNo: string; paidAt: string; amount: number; method: 'FEEXPAY' | 'TRANSFER' | 'CASH';
  client: { name: string; company: string | null }; issuer: Record<string, string>;
  quote: { number: string; title: string } | null; installment: string | null; deep: boolean;
}

/** Reçu imprimable, lu dans le navigateur à chaque visite (comme le devis) : jamais mis en cache. */
export function ReceiptView({ token, t, q }: { token: string; t: Dict['pages']['receipt']; q: Dict['pages']['quote'] }) {
  const { lang } = useSite();
  const [r, setR] = useState<Receipt | null>(null);
  const [state, setState] = useState<'loading' | 'missing' | 'error' | 'ok'>('loading');
  const load = useCallback(() => {
    api<Receipt>(`/receipts/${encodeURIComponent(token)}`).then((d) => { setR(d); setState('ok'); }, (e) => setState((e as ApiError).status === 404 ? 'missing' : 'error'));
  }, [token]);
  useEffect(load, [load]);

  if (state === 'loading') return <p role="status" className="text-[17px] text-steel">{q.loading}</p>;
  if (state !== 'ok' || !r) return <div role="alert" className="max-w-xl text-[18px] leading-relaxed">{state === 'missing' ? t.notFound : q.error}{state === 'error' && <button type="button" onClick={load} className={buttonClass('outline', 'mt-6 flex')}>{q.retry}</button>}</div>;

  const i = r.issuer;
  const object = r.deep ? t.deep : [r.quote && `${t.quote} ${r.quote.number} · ${r.quote.title}`, r.installment].filter(Boolean).join(' · ');
  const legal = [i['legal.form'], i['legal.rccm'] && `RCCM ${i['legal.rccm']}`, i['legal.ifu'] && `IFU ${i['legal.ifu']}`].filter(Boolean).join(' · ');
  const contact = [i['contact.email'], i['contact.phone']].filter(Boolean).join(' · ');
  const row = 'grid gap-1 border-t border-line py-4 sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-6';
  return (
    <>
      <article className="mx-auto max-w-3xl rounded-2xl border border-line bg-white p-6 sm:p-12 print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-6 pb-8">
          <div>
            <Logo />
            <div className="mt-4 text-[14.5px] leading-relaxed text-steel">
              {i['legal.name'] && <p className="font-semibold text-night">{i['legal.name']}</p>}
              {legal && <p>{legal}</p>}
              {i['legal.address'] && <p>{i['legal.address']}</p>}
              {contact && <p>{contact}</p>}
            </div>
          </div>
          <div className="text-right">
            <h1 className="text-[32px] font-bold leading-none tracking-[-0.03em]">{t.title}</h1>
            <p className="mt-2 text-[16px] tabular-nums">{t.number} {r.receiptNo}</p>
          </div>
        </header>
        <dl className="border-b border-line text-[16px]">
          <div className={row}><dt className="text-steel">{t.to}</dt><dd className="font-semibold">{r.client.name}{r.client.company && `, ${r.client.company}`}</dd></div>
          <div className={row}><dt className="text-steel">{t.object}</dt><dd>{object}</dd></div>
          <div className={row}><dt className="text-steel">{t.date}</dt><dd>{longDate(r.paidAt, lang)}</dd></div>
          <div className={row}><dt className="text-steel">{t.method}</dt><dd>{t.methods[r.method]}</dd></div>
          <div className={row}><dt className="text-steel">{t.amount}</dt><dd className="text-[24px] font-bold tabular-nums">{fcfa(r.amount, lang)}</dd></div>
        </dl>
      </article>
      <div className="mx-auto mt-8 max-w-3xl"><PrintButton label={t.print} /></div>
    </>
  );
}
