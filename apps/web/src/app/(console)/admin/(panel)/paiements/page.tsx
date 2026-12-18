'use client';

import { ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { DataTable, PageTitle, Pager, Panel, Pill, small, State, Tabs, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { dayTime, METHODS, money, PAYMENT_STATUSES, publicLink, type Method, type Paged, type PaymentStatus } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/use-api';

interface Row { id: string; label: string; amount: number; method: Method; status: PaymentStatus; receiptNo: string | null; paidAt: string | null; createdAt: string; token: string; providerRef: string | null; recordedBy: string | null; quoteId: string | null; lead: { id: string; name: string; company: string | null } }

export default function PaymentsPage() {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [status, setStatus] = useState<PaymentStatus | ''>('SUCCEEDED');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<Paged<Row> & { received: number }>(`/admin/payments?status=${status}&page=${page}`);
  return (
    <>
      <PageTitle title="Paiements" text={data ? `Total reçu : ${money(data.received)}` : undefined} />
      <div className="mb-5"><Tabs label="Statut" value={status} set={(v) => { setStatus(v); setPage(1); }} options={[...(Object.entries(PAYMENT_STATUSES) as [PaymentStatus, string][]), ['', 'Tous']]} /></div>
      {status === 'PENDING' && <p className="mb-5 max-w-3xl text-[15px] leading-relaxed text-steel">Un paiement en attente avec une référence FeexPay n’a pas pu être vérifié, souvent parce que FeexPay ne répondait pas. Vérifiez-le ici avant de demander au client de payer à nouveau.</p>}
      <Panel>
        {data?.items.length && !error ? (
          <>
            <DataTable rows={data.items} columns={[
              { label: 'Paiement', cell: (p) => <span className="font-semibold tabular-nums">{money(p.amount)}<span className="block text-[14px] font-normal text-steel">{p.label}</span></span> },
              { label: 'Client', cell: (p) => <Link href={`/admin/prospects/${p.lead.id}`} className="hover:underline">{p.lead.name}{p.lead.company && `, ${p.lead.company}`}</Link> },
              { label: 'Moyen', cell: (p) => <span>{METHODS[p.method]}{p.recordedBy && <span className="block text-[13.5px] text-steel">par {p.recordedBy}</span>}</span> },
              { label: 'Date', cell: (p) => dayTime(p.paidAt ?? p.createdAt) },
              { label: 'Statut', cell: (p) => <Pill status={p.status} label={PAYMENT_STATUSES[p.status]} /> },
              { label: 'Reçu', cell: (p) => p.status === 'SUCCEEDED' ? <a href={publicLink(`/recu/${p.token}`)} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-ember"><span className="tabular-nums">{p.receiptNo}</span> <ExternalLink size={14} /></a>
                : p.status === 'PENDING' && p.method === 'FEEXPAY' && p.providerRef ? <button type="button" disabled={busy} onClick={() => void run(async () => { await call(`/admin/payments/${p.id}/recheck`, { body: {} }); await reload(); }, 'Paiement confirmé par FeexPay')} className={buttonClass('outline', small)}>Vérifier chez FeexPay</button> : '—' },
            ]} />
            <Pager page={page} total={data.total} go={setPage} />
          </>
        ) : <State error={error} loading={loading} empty="Aucun paiement ici." retry={reload} />}
      </Panel>
    </>
  );
}
