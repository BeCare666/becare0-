'use client';

import Link from 'next/link';
import { useState } from 'react';
import { DataTable, PageTitle, Pager, Panel, State } from '@/components/admin/ui';
import { day, type Paged } from '@/lib/admin';
import { useApi } from '@/lib/use-api';

interface Row { id: string; score: number; createdAt: string; locale: string; lead: { id: string; name: string; email: string; company: string | null; sector: string | null } }

export default function DiagnosticsPage() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<Paged<Row>>(`/admin/diagnostics?page=${page}`);
  return (
    <>
      <PageTitle title="Diagnostics" text="Les résultats remplis sur le site, du plus récent au plus ancien." />
      <Panel>
        {data?.items.length && !error ? (
          <>
            <DataTable rows={data.items} columns={[
              { label: 'Prospect', cell: (d) => <><Link href={`/admin/diagnostics/${d.id}`} className="break-words font-semibold hover:text-ember">{d.lead.name}</Link><span className="block break-all text-[14px] text-steel">{d.lead.company || d.lead.email}</span></> },
              { label: 'Score', cell: (d) => <b className="tabular-nums">{d.score}/100</b> },
              { label: 'Secteur', cell: (d) => d.lead.sector || <span className="text-steel">Non précisé</span> },
              { label: 'Langue', cell: (d) => (d.locale === 'en' ? 'Anglais' : 'Français') },
              { label: 'Rempli le', cell: (d) => <span className="whitespace-nowrap tabular-nums">{day(d.createdAt)}</span> },
            ]} />
            <Pager page={page} total={data.total} go={setPage} />
          </>
        ) : <State error={error} loading={loading} empty="Aucun diagnostic rempli pour le moment." retry={reload} />}
      </Panel>
    </>
  );
}
