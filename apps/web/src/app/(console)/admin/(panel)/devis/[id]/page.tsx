'use client';

import { Copy, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ManualPayment, type ManualTarget } from '@/components/admin/manual-payment';
import { QuoteForm } from '@/components/admin/quote-form';
import { Dialog, PageTitle, Panel, Pill, small, State, useAction, useToast } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { day, dayTime, METHODS, money, PAYMENT_STATUSES, publicLink, QUOTE_STATUSES, type Method, type PaymentStatus, type QuoteStatus } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/use-api';

interface Payment { id: string; installmentId: string | null; amount: number; method: Method; status: PaymentStatus; receiptNo: string | null; paidAt: string | null; token: string; recordedBy: string | null; note: string | null; providerRef: string | null; createdAt: string }
interface Quote {
  id: string; number: string; title: string; status: QuoteStatus; total: number; deduction: number; support: number; notes: string | null; validUntil: string | null; locale: string; link: string;
  sentAt: string | null; acceptedAt: string | null; acceptedIp: string | null; createdAt: string;
  lines: { label: string; amount: number }[];
  installments: { id: string; label: string; amount: number; dueAt: string | null; paidAt: string | null }[];
  payments: Payment[];
  project: { id: string } | null;
  lead: { id: string; name: string; company: string | null; email: string };
}

export default function QuotePage() {
  const { id } = useParams<{ id: string }>();
  const { call } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const { busy, run } = useAction();
  const { data: q, error, loading, reload } = useApi<Quote>(`/admin/quotes/${id}`);
  const [editing, setEditing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [manual, setManual] = useState<ManualTarget | null>(null);
  const back = { href: '/admin/devis', label: 'Devis' };
  if (!q) return <><PageTitle title="Devis" back={back} /><Panel><State error={error} loading={loading} retry={reload} /></Panel></>;

  const editable = q.status === 'DRAFT' || q.status === 'SENT';
  const ok = q.payments.filter((p) => p.status === 'SUCCEEDED');
  const paidOn = (iid: string) => ok.filter((p) => p.installmentId === iid).reduce((s, p) => s + p.amount, 0);
  const send = () => run(async () => {
    const r = await call<{ emailed: boolean }>(`/admin/quotes/${id}/send`, { body: {} });
    await reload();
    toast(r.emailed ? `Devis envoyé à ${q.lead.email}.` : 'Devis marqué comme envoyé, mais l’email n’est pas parti. Copiez le lien et envoyez-le vous-même.', !r.emailed);
  });
  const copy = () => navigator.clipboard.writeText(q.link).then(() => toast('Lien copié'), () => toast('Copie impossible : sélectionnez le lien à la main', true));

  if (editing) {
    return (
      <>
        <PageTitle title={`Modifier ${q.number}`} text={q.status === 'SENT' ? 'Le client verra la nouvelle version sur le même lien.' : undefined} back={{ href: `/admin/devis/${id}`, label: q.number }} />
        <div className="max-w-4xl">
          <QuoteForm initial={{ ...q, notes: q.notes ?? '' }} deduction={q.deduction} busy={busy} submitLabel="Enregistrer"
            onSubmit={(body) => void run(async () => { await call(`/admin/quotes/${id}`, { method: 'PUT', body }); await reload(); setEditing(false); }, 'Devis enregistré')} />
          <button type="button" onClick={() => setEditing(false)} className="mt-4 min-h-11 text-[15px] font-semibold text-steel hover:text-night">Annuler les modifications</button>
        </div>
      </>
    );
  }

  return (
    <>
      <PageTitle title={`${q.number} · ${q.title}`} text={`${q.lead.name}${q.lead.company ? `, ${q.lead.company}` : ''} · créé le ${day(q.createdAt)}`} back={back}>
        <Pill status={q.status} label={QUOTE_STATUSES[q.status]} />
        {editable && <button type="button" onClick={() => setEditing(true)} className={buttonClass('outline', small)}>Modifier</button>}
        {editable && <button type="button" disabled={busy} onClick={() => void send()} className={buttonClass('primary', small)}>{q.status === 'DRAFT' ? 'Envoyer au client' : 'Renvoyer l’email'}</button>}
        {q.project ? <Link href={`/admin/projets/${q.project.id}`} className={buttonClass('dark', small)}>Ouvrir le projet</Link>
          : (q.status === 'ACCEPTED' || q.status === 'PAID') && <button type="button" disabled={busy} onClick={() => void run(async () => { const p = await call<{ id: string }>('/admin/projects', { body: { quoteId: id } }); router.push(`/admin/projets/${p.id}`); })} className={buttonClass('primary', small)}>Créer le projet</button>}
      </PageTitle>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Panel title="Contenu">
            <ul className="divide-y divide-line text-[15.5px]">
              {q.lines.map((l, i) => <li key={i} className="flex justify-between gap-6 px-5 py-3"><span>{l.label}</span><span className="whitespace-nowrap tabular-nums">{money(l.amount)}</span></li>)}
              {q.deduction > 0 && <li className="flex justify-between gap-6 px-5 py-3"><span>Diagnostic approfondi déjà réglé</span><span className="whitespace-nowrap tabular-nums">− {money(q.deduction)}</span></li>}
              {q.support > 0 && <li className="flex justify-between gap-6 px-5 py-3"><span>Part prise en charge par BeCare</span><span className="whitespace-nowrap tabular-nums">− {money(q.support)}</span></li>}
              <li className="flex justify-between gap-6 px-5 py-3.5 text-[17px] font-bold"><span>Total</span><span className="tabular-nums">{money(q.total)}</span></li>
            </ul>
            {q.notes && <p className="whitespace-pre-line border-t border-line px-5 py-4 text-[15px] leading-relaxed text-steel">{q.notes}</p>}
          </Panel>

          <Panel title="Acompte et échéances">
            <ul className="divide-y divide-line">
              {q.installments.map((i) => {
                const left = i.amount - paidOn(i.id);
                return (
                  <li key={i.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 text-[15.5px]">
                    <span><b>{i.label}</b> · <span className="tabular-nums">{money(i.amount)}</span>{i.dueAt && <span className="block text-[14px] text-steel">Avant le {day(i.dueAt)}</span>}</span>
                    {i.paidAt ? <Pill status="SUCCEEDED" label={`Réglé le ${day(i.paidAt)}`} />
                      : <span className="flex flex-wrap items-center gap-3">{left < i.amount && <span className="text-[14px] text-steel tabular-nums">Reste {money(left)}</span>}
                        {(q.status === 'SENT' || q.status === 'ACCEPTED') && <button type="button" onClick={() => setManual({ installmentId: i.id, label: `${q.number} · ${i.label}`, client: q.lead.name, max: left })} className={buttonClass('outline', small)}>Virement ou espèces</button>}</span>}
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel title="Paiements">
            {q.payments.length ? (
              <ul className="divide-y divide-line">
                {q.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 px-5 py-4 text-[15px]">
                    <div className="min-w-0">
                      <p className="font-medium"><span className="tabular-nums">{money(p.amount)}</span> · {METHODS[p.method]} {p.receiptNo && <>· reçu <span className="tabular-nums">{p.receiptNo}</span></>}</p>
                      <p className="text-[14px] text-steel">{p.paidAt ? `Reçu le ${dayTime(p.paidAt)}` : `Commencé le ${dayTime(p.createdAt)}`}{p.recordedBy && `, enregistré par ${p.recordedBy}`}</p>
                      {p.note && <p className="mt-1 break-words text-[14.5px]">{p.note}</p>}
                    </div>
                    <span className="flex flex-wrap items-center gap-3">
                      <Pill status={p.status} label={PAYMENT_STATUSES[p.status]} />
                      {p.status === 'SUCCEEDED' && <a href={publicLink(`/recu/${p.token}`, q.locale)} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-ember">Reçu <ExternalLink size={14} /></a>}
                      {p.status === 'PENDING' && p.method === 'FEEXPAY' && p.providerRef && <button type="button" disabled={busy} onClick={() => void run(async () => { await call(`/admin/payments/${p.id}/recheck`, { body: {} }); await reload(); }, 'Paiement confirmé par FeexPay')} className={buttonClass('outline', small)}>Vérifier chez FeexPay</button>}
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p className="px-5 py-6 text-[15px] text-steel">Aucun paiement pour le moment.</p>}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Lien du client">
            <div className="space-y-3 p-5">
              {q.status === 'DRAFT' ? <p className="text-[15px] leading-relaxed text-steel">Le lien fonctionne dès l’envoi du devis.</p> : <>
                <input readOnly value={q.link} aria-label="Lien privé du devis" onFocus={(e) => e.currentTarget.select()} className="w-full rounded-lg border border-line bg-mist px-3 py-2 text-[14px]" />
                <div className="flex flex-wrap gap-2.5">
                  <button type="button" onClick={() => void copy()} className={buttonClass('dark', small)}><Copy size={16} /> Copier</button>
                  <a href={q.link} target="_blank" rel="noopener" className={buttonClass('outline', small)}><ExternalLink size={16} /> Ouvrir</a>
                </div>
              </>}
            </div>
          </Panel>
          <Panel title="Suivi">
            <dl className="space-y-2.5 px-5 py-4 text-[15px]">
              <div className="flex justify-between gap-4"><dt className="text-steel">Client</dt><dd><Link href={`/admin/prospects/${q.lead.id}`} className="font-medium text-ember underline underline-offset-4">{q.lead.name}</Link></dd></div>
              <div className="flex justify-between gap-4"><dt className="text-steel">Langue</dt><dd>{q.locale === 'en' ? 'Anglais' : 'Français'}</dd></div>
              {q.validUntil && <div className="flex justify-between gap-4"><dt className="text-steel">Valable jusqu’au</dt><dd>{day(q.validUntil)}</dd></div>}
              {q.sentAt && <div className="flex justify-between gap-4"><dt className="text-steel">Envoyé</dt><dd>{dayTime(q.sentAt)}</dd></div>}
              {q.acceptedAt && <div className="flex justify-between gap-4"><dt className="text-steel">Accepté</dt><dd className="text-right">{dayTime(q.acceptedAt)}<span className="block text-[13.5px] text-steel">depuis {q.acceptedIp}</span></dd></div>}
              <div className="flex justify-between gap-4"><dt className="text-steel">Reçu</dt><dd className="tabular-nums">{money(ok.reduce((s, p) => s + p.amount, 0))}</dd></div>
            </dl>
          </Panel>
          {q.status !== 'CANCELLED' && q.status !== 'PAID' && !ok.length && !q.project && <button type="button" onClick={() => setCancelling(true)} className="min-h-11 px-1 text-[14.5px] font-medium text-steel hover:text-ember">Annuler ce devis</button>}
        </div>
      </div>

      <ManualPayment target={manual} onClose={() => setManual(null)} onDone={reload} />
      <Dialog open={cancelling} onClose={() => setCancelling(false)} title={`Annuler ${q.number} ?`}>
        <p className="text-[15.5px] leading-relaxed">Le client verra que ce devis est annulé et ne pourra plus l’accepter ni le payer. {q.deduction > 0 && 'La déduction du diagnostic approfondi passera au prochain devis.'}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={() => setCancelling(false)} className={buttonClass('outline', small)}>Garder</button>
          <button type="button" disabled={busy} onClick={async () => { if (await run(async () => { await call(`/admin/quotes/${id}/cancel`, { body: {} }); await reload(); }, 'Devis annulé')) setCancelling(false); }} className={buttonClass('primary', small)}>Annuler le devis</button>
        </div>
      </Dialog>
    </>
  );
}
