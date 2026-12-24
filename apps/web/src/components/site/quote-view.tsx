'use client';

import { Printer } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import type { Dict } from '@/i18n';
import { api, type ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { payOnline } from '@/lib/feexpay';
import { fcfa, fill, longDate } from '@/lib/money';
import { useSite } from '@/lib/site-context';

export interface Receipt { receiptNo: string; amount: number; paidAt: string; token: string }
interface Quote {
  number: string; title: string; lines: { label: string; amount: number }[]; deduction: number; support?: number; total: number; notes: string | null; validUntil: string | null;
  status: 'SENT' | 'ACCEPTED' | 'PAID' | 'CANCELLED'; sentAt: string | null; acceptedAt: string | null; expired: boolean;
  client: { name: string; company: string | null };
  installments: { id: string; label: string; amount: number; dueAt: string | null; remaining: number }[];
  payments: Receipt[]; transfer: string | null; online: boolean;
}
type T = Dict['pages']['quote'];

/** Reçus déjà émis, avec lien vers chacun. */
export function ReceiptList({ items, title, more }: { items: Receipt[]; title: string; more: string }) {
  const { lang, href } = useSite();
  if (!items.length) return null;
  return (
    <section className="no-print">
      <h2 className="text-[22px] font-bold tracking-tight">{title}</h2>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {items.map((p) => (
          <li key={p.token} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3.5 text-[16px]">
            <span><b className="tabular-nums">{p.receiptNo}</b> · {longDate(p.paidAt, lang)} · {fcfa(p.amount, lang)}</span>
            <Link href={href(`/recu/${p.token}`)} className="inline-flex min-h-11 items-center font-semibold text-ember underline underline-offset-4">{more}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Paiement en ligne puis rechargement : seul le serveur dit si le paiement est enregistré. */
export function usePay(path: string, token: string, reload: () => Promise<number | null>, t: { failed: string; unavailable: string; error: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const pay = async (paidBefore: number) => {
    setBusy(true);
    setMessage('');
    try {
      await payOnline(path, token);
      const paid = await reload();
      if (paid !== null && paid <= paidBefore) setMessage(t.failed);
    } catch (e) {
      setMessage((e as Error).message === 'unavailable' || (e as ApiError).status === 503 ? t.unavailable : (e as ApiError).status === 402 ? t.failed : t.error);
    } finally {
      setBusy(false);
    }
  };
  return { busy, message, pay };
}

export function QuoteView({ token, t }: { token: string; t: T }) {
  const { lang, href, d } = useSite();
  const [q, setQ] = useState<Quote | null>(null);
  const [state, setState] = useState<'loading' | 'missing' | 'error' | 'ok'>('loading');
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const d = await api<Quote>(`/quotes/${token}`);
      setQ(d);
      setState('ok');
      return d.payments.length;
    } catch (e) {
      setState((e as ApiError).status === 404 ? 'missing' : 'error');
      return null;
    }
  }, [token]);
  useEffect(() => { void load(); }, [load]);
  const { busy, message, pay } = usePay(`/quotes/${token}/checkout`, token, load, t);

  if (state === 'loading') return <p role="status" className="text-[17px] text-steel">{t.loading}</p>;
  if (state !== 'ok' || !q) return <div role="alert" className="max-w-xl text-[18px] leading-relaxed">{state === 'missing' ? t.notFound : t.error}{state === 'error' && <button type="button" onClick={() => void load()} className={buttonClass('outline', 'mt-6 flex')}>{t.retry}</button>}</div>;

  const money = (n: number) => fcfa(n, lang);
  const next = q.installments.find((i) => i.remaining > 0);
  const accept = async (form: HTMLFormElement) => {
    setAccepting(true);
    setError('');
    try {
      await api(`/quotes/${token}/accept`, { body: { consent: (new FormData(form).get('consent')) === 'on' } });
      await load();
    } catch (e) {
      setError((e as Error).message || t.error);
    } finally {
      setAccepting(false);
    }
  };
  const row = 'flex items-baseline justify-between gap-6 py-3.5';

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
      <article className="rounded-2xl border border-line bg-white p-6 sm:p-10 print:border-0 print:p-0">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-line pb-7">
          <div>
            <p className="text-[15px] text-steel">{t.title} <span className="tabular-nums">{q.number}</span></p>
            <h1 className="mt-1 text-[30px] font-bold leading-tight tracking-[-0.03em]">{q.title}</h1>
          </div>
          <dl className="space-y-1 text-[15px]">
            <div><dt className="inline text-steel">{t.for} : </dt><dd className="inline font-semibold">{q.client.name}{q.client.company && `, ${q.client.company}`}</dd></div>
            {q.sentAt && <div><dt className="inline text-steel">{t.sent} </dt><dd className="inline">{longDate(q.sentAt, lang)}</dd></div>}
            {q.validUntil && <div><dt className="inline text-steel">{t.valid} </dt><dd className="inline">{longDate(q.validUntil, lang)}</dd></div>}
          </dl>
        </header>

        <table className="mt-6 w-full text-[16px]">
          <thead><tr className="border-b border-line text-left text-[14px] text-steel"><th scope="col" className="pb-2 font-medium">{t.item}</th><th scope="col" className="pb-2 text-right font-medium">{t.amount}</th></tr></thead>
          <tbody className="divide-y divide-line">
            {q.lines.map((l, i) => <tr key={i}><td className="py-3.5 pr-6">{l.label}</td><td className="whitespace-nowrap py-3.5 text-right tabular-nums">{money(l.amount)}</td></tr>)}
            {q.deduction > 0 && <tr><td className="py-3.5 pr-6">{t.deduction}</td><td className="whitespace-nowrap py-3.5 text-right tabular-nums">− {money(q.deduction)}</td></tr>}
            {!!q.support && <tr><td className="py-3.5 pr-6">{t.support}</td><td className="whitespace-nowrap py-3.5 text-right tabular-nums">− {money(q.support)}</td></tr>}
          </tbody>
          <tfoot><tr className="border-t-2 border-night text-[19px] font-bold"><td className="pt-4">{t.total}</td><td className="whitespace-nowrap pt-4 text-right tabular-nums">{money(q.total)}</td></tr></tfoot>
        </table>

        <h2 className="mt-10 text-[20px] font-bold tracking-tight">{t.plan}</h2>
        <ul className="mt-3 divide-y divide-line border-y border-line text-[16px]">
          {q.installments.map((i, n) => (
            <li key={i.id} className={row}>
              <span><span className="font-semibold">{i.label}</span><span className="block text-[14.5px] text-steel">{i.dueAt ? `${t.due} ${longDate(i.dueAt, lang)}` : n === 0 ? t.onAccept : ''}</span></span>
              <span className="text-right tabular-nums">{money(i.amount)}<span className={cn('block text-[14.5px]', i.remaining ? 'text-steel' : 'font-semibold text-[#1F6B4A]')}>{!i.remaining ? t.paid : i.remaining < i.amount ? `${t.left} : ${money(i.remaining)}` : ''}</span></span>
            </li>
          ))}
        </ul>
        {q.notes && <><h2 className="mt-10 text-[20px] font-bold tracking-tight">{t.notes}</h2><p className="mt-3 whitespace-pre-line text-[16px] leading-relaxed text-steel">{q.notes}</p></>}
        {q.acceptedAt && <p className="mt-10 text-[15px] text-steel">{t.accepted} {longDate(q.acceptedAt, lang)}</p>}
      </article>

      <aside className="no-print space-y-10 self-start">
        {q.status === 'CANCELLED' && <p className="rounded-2xl bg-fog p-6 text-[17px] leading-relaxed">{t.cancelled}</p>}
        {q.status === 'SENT' && (q.expired ? <p className="rounded-2xl bg-fog p-6 text-[17px] leading-relaxed">{t.expired}</p> : (
          <form className="rounded-2xl bg-fog p-6" onSubmit={(e) => { e.preventDefault(); void accept(e.currentTarget); }}>
            <h2 className="text-[22px] font-bold tracking-tight">{t.acceptTitle}</h2>
            <div className="mt-4 flex items-start gap-3 text-[16px] leading-snug"><input id="consent" name="consent" type="checkbox" required className="mt-0.5 h-5 w-5 shrink-0 accent-night" /><label htmlFor="consent">{t.accept}</label></div>
            <p role="alert" className={error ? 'mt-4 rounded-xl bg-flame/15 px-4 py-3 text-[16px] font-medium' : 'sr-only'}>{error}</p>
            <button disabled={accepting} className={buttonClass('primary', 'mt-5 w-full')}>{t.acceptButton}</button>
          </form>
        ))}
        {q.status === 'ACCEPTED' && next && (
          <section className="rounded-2xl bg-fog p-6">
            <h2 className="text-[22px] font-bold tracking-tight">{t.payTitle}</h2>
            <p className="mt-1 text-[16px] text-steel">{next.label} : {money(next.remaining)}</p>
            {q.online && <>
              <button type="button" disabled={busy} onClick={() => void pay(q.payments.length)} className={buttonClass('primary', 'mt-5 w-full')}>{busy ? t.paying : fill(t.online, money(next.remaining))}</button>
              <p className="mt-3 text-[14.5px] leading-relaxed text-steel">{t.onlineNote}</p>
            </>}
            <p role="alert" className={message ? 'mt-4 rounded-xl bg-flame/15 px-4 py-3 text-[16px] font-medium' : 'sr-only'}>{message}</p>
            {q.transfer && <><h3 className="mt-6 text-[17px] font-bold">{t.transfer}</h3><p className="mt-1 whitespace-pre-line text-[15.5px] leading-relaxed">{q.transfer}</p></>}
            <h3 className="mt-6 text-[17px] font-bold">{t.cash}</h3>
            <p className="mt-1 text-[15.5px] leading-relaxed">{t.cashText} <Link href={href('/contact')} className="font-semibold text-ember underline underline-offset-4">{d.nav.groups.company.items.contact[0]}</Link></p>
          </section>
        )}
        {q.status === 'PAID' && <p className="rounded-2xl bg-fog p-6 text-[17px] font-semibold leading-relaxed">{t.done}</p>}
        <ReceiptList items={q.payments} title={t.receipts} more={t.receipt} />
        <div>
          <button type="button" onClick={() => window.print()} className={buttonClass('outline', 'w-full')}><Printer size={18} /> {t.print}</button>
          <p className="mt-3 text-[14.5px] text-steel">{t.private}</p>
        </div>
      </aside>
    </div>
  );
}
