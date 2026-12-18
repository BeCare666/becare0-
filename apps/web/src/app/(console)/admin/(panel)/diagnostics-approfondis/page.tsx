'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ManualPayment, type ManualTarget } from '@/components/admin/manual-payment';
import { field, PageTitle, Pager, Panel, Pill, small, State, Tabs, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { day, DEEP_STATUSES, money, type DeepStatus, type Paged } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

interface Row { id: string; message: string | null; amount: number; deductible: number; status: DeepStatus; createdAt: string; lead: { id: string; name: string; company: string | null; email: string; phone: string | null }; quote: { id: string; number: string } | null }
const label = 'block text-[15px] font-medium';
const input = cn(field, 'mt-1.5 font-normal');

/** Prix, déduction et coordonnées de virement. Modifiables par les administrateurs. */
function Settings() {
  const { call, user } = useAuth();
  const { busy, run } = useAction();
  const { data, reload } = useApi<Record<string, unknown>>('/admin/billing/settings');
  const [form, setForm] = useState({ price: '', deduction: '', transfer: '' });
  useEffect(() => {
    if (data) setForm({ price: data['deep.price'] ? String(data['deep.price']) : '', deduction: typeof data['deep.deduction'] === 'number' ? String(data['deep.deduction']) : '', transfer: (data['payment.transfer'] as string) ?? '' });
  }, [data]);
  const admin = user?.role === 'ADMIN';
  const n = (s: string) => (s.trim() === '' ? null : Number(s));
  return (
    <Panel title="Réglages">
      <form className="space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call('/admin/billing/settings', { method: 'PUT', body: { values: { 'deep.price': n(form.price), 'deep.deduction': n(form.deduction), 'payment.transfer': form.transfer } } }); await reload(); }, 'Réglages enregistrés'); }}>
        <fieldset disabled={!admin || !data} className="space-y-4">
          <label className={label}>Prix du diagnostic approfondi (FCFA)<input type="number" min={1} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className={cn(input, 'tabular-nums')} /><span className="mt-1 block text-[14px] font-normal text-steel">Vide : l’offre n’apparaît pas sur le site.</span></label>
          <label className={label}>Montant déduit du premier devis (FCFA)<input type="number" min={0} value={form.deduction} onChange={(e) => setForm({ ...form, deduction: e.target.value })} className={cn(input, 'tabular-nums')} /><span className="mt-1 block text-[14px] font-normal text-steel">Vide : le prix payé est déduit en entier. 0 : aucune déduction.</span></label>
          <label className={label}>Coordonnées pour un virement<textarea rows={4} maxLength={1000} value={form.transfer} onChange={(e) => setForm({ ...form, transfer: e.target.value })} placeholder="Banque, titulaire, numéro de compte…" className={cn(input, 'py-2.5')} /><span className="mt-1 block text-[14px] font-normal text-steel">Affichées sur le devis du client après acceptation. Vide : rien n’est affiché.</span></label>
        </fieldset>
        {admin ? <button type="submit" disabled={busy || !data} className={buttonClass('dark', cn(small, 'w-full'))}>Enregistrer</button> : <p className="text-[14.5px] text-steel">Seul un administrateur peut modifier ces réglages.</p>}
      </form>
    </Panel>
  );
}

export default function DeepPage() {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [status, setStatus] = useState<DeepStatus | ''>('PAID');
  const [page, setPage] = useState(1);
  const [manual, setManual] = useState<ManualTarget | null>(null);
  const { data, error, loading, reload } = useApi<Paged<Row>>(`/admin/deep-diagnostics?status=${status}&page=${page}`);
  const set = (r: Row, s: DeepStatus, done: string) => run(async () => { await call(`/admin/deep-diagnostics/${r.id}`, { method: 'PATCH', body: { status: s } }); await reload(); }, done);
  return (
    <>
      <PageTitle title="Diagnostics approfondis" text="Commandés et payés sur le site. Le montant fixé ici est déduit du premier devis du client." />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <div className="mb-5"><Tabs label="Statut" value={status} set={(v) => { setStatus(v); setPage(1); }} options={[...(Object.entries(DEEP_STATUSES) as [DeepStatus, string][]), ['', 'Toutes']]} /></div>
          <Panel>
            {data?.items.length && !error ? (
              <>
                <ul className="divide-y divide-line">
                  {data.items.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 px-5 py-5">
                      <div className="min-w-0 flex-1 basis-72">
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[17px] font-semibold"><Link href={`/admin/prospects/${r.lead.id}`} className="text-ember underline underline-offset-4">{r.lead.name}</Link> <Pill status={r.status} label={DEEP_STATUSES[r.status]} /></p>
                        <p className="mt-1 text-[15px] text-steel">{[r.lead.company, r.lead.email, r.lead.phone].filter(Boolean).join(' · ')}</p>
                        {r.message && <p className="mt-2 whitespace-pre-line break-words text-[15px] leading-relaxed">{r.message}</p>}
                        <p className="mt-2 text-[14px] text-steel">Commandé le {day(r.createdAt)} · <span className="tabular-nums">{money(r.amount)}</span>{r.status !== 'PENDING_PAYMENT' && r.deductible > 0 && (r.quote ? <> · déduit du devis <Link href={`/admin/devis/${r.quote.id}`} className="underline">{r.quote.number}</Link></> : ` · ${money(r.deductible)} à déduire du premier devis`)}</p>
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        {r.status === 'PENDING_PAYMENT' && <><button type="button" onClick={() => setManual({ deepDiagnosticId: r.id, label: 'Diagnostic approfondi', client: r.lead.name, max: r.amount, fixed: true })} className={buttonClass('outline', small)}>Virement ou espèces</button>
                          <button type="button" disabled={busy} onClick={() => void set(r, 'CANCELLED', 'Commande annulée')} className={buttonClass('outline', small)}>Annuler</button></>}
                        {r.status === 'PAID' && <button type="button" disabled={busy} onClick={() => void set(r, 'DONE', 'Diagnostic marqué comme réalisé')} className={buttonClass('dark', small)}>Réalisé</button>}
                        {r.status === 'DONE' && <button type="button" disabled={busy} onClick={() => void set(r, 'PAID', 'Remis à réaliser')} className={buttonClass('outline', small)}>Remettre à réaliser</button>}
                      </div>
                    </li>
                  ))}
                </ul>
                <Pager page={page} total={data.total} go={setPage} />
              </>
            ) : <State error={error} loading={loading} empty="Aucune commande ici." retry={reload} />}
          </Panel>
        </div>
        <Settings />
      </div>
      <ManualPayment target={manual} onClose={() => setManual(null)} onDone={reload} />
    </>
  );
}
