'use client';

import Link from 'next/link';
import { useState } from 'react';
import { DataTable, PageTitle, Pager, Panel, Pill, State, Tabs } from '@/components/admin/ui';
import { day, money, QUOTE_STATUSES, type Paged, type QuoteStatus } from '@/lib/admin';
import { useApi } from '@/lib/use-api';

interface Row { id: string; number: string; title: string; total: number; status: QuoteStatus; createdAt: string; sentAt: string | null; lead: { id: string; name: string; company: string | null } }

export default function QuotesPage() {
  const [status, setStatus] = useState<QuoteStatus | ''>('');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<Paged<Row>>(`/admin/quotes?status=${status}&page=${page}`);
  return (
    <>
      <PageTitle title="Devis" text="Un devis se crée depuis la fiche d’un prospect, puis part au client par un lien privé." />
      <div className="mb-5"><Tabs label="Statut" value={status} set={(v) => { setStatus(v); setPage(1); }} options={[['', 'Tous'], ...(Object.entries(QUOTE_STATUSES) as [QuoteStatus, string][])]} /></div>
      <Panel>
        {data?.items.length && !error ? (
          <>
            <DataTable rows={data.items} columns={[
              { label: 'Devis', cell: (q) => <Link href={`/admin/devis/${q.id}`} className="font-semibold text-ember underline underline-offset-4"><span className="tabular-nums">{q.number}</span> · {q.title}</Link> },
              { label: 'Client', cell: (q) => <Link href={`/admin/prospects/${q.lead.id}`} className="hover:underline">{q.lead.name}{q.lead.company && `, ${q.lead.company}`}</Link> },
              { label: 'Total', cell: (q) => <span className="tabular-nums">{money(q.total)}</span> },
              { label: 'Statut', cell: (q) => <Pill status={q.status} label={QUOTE_STATUSES[q.status]} /> },
              { label: 'Date', cell: (q) => day(q.sentAt ?? q.createdAt) },
            ]} />
            <Pager page={page} total={data.total} go={setPage} />
          </>
        ) : <State error={error} loading={loading} empty="Aucun devis ici. Ouvrez la fiche d’un prospect pour en créer un." retry={reload} />}
      </Panel>
    </>
  );
}
