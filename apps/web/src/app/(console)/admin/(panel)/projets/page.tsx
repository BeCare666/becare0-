'use client';

import Link from 'next/link';
import { useState } from 'react';
import { DataTable, PageTitle, Pager, Panel, Pill, State, Tabs } from '@/components/admin/ui';
import { day, type Paged } from '@/lib/admin';
import type { StepStatus } from '@/lib/project';
import { useApi } from '@/lib/use-api';

interface Row { id: string; title: string; openedAt: string | null; closedAt: string | null; updatedAt: string; lead: { id: string; name: string; company: string | null }; steps: { status: StepStatus }[] }
const state = (p: Row) => (p.closedAt ? <Pill status="DONE" label="Terminé" /> : p.openedAt ? <Pill status="ACCEPTED" label="Suivi par le client" /> : <Pill status="DRAFT" label="En préparation" />);

export default function ProjectsPage() {
  const [filter, setFilter] = useState<'' | 'draft' | 'open' | 'closed'>('');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<Paged<Row>>(`/admin/projects?state=${filter}&page=${page}`);
  return (
    <>
      <PageTitle title="Projets" text="Un projet se crée depuis un devis accepté. Le client le suit dans son espace une fois que vous l’avez ouvert." />
      <div className="mb-5"><Tabs label="État" value={filter} set={(v) => { setFilter(v); setPage(1); }} options={[['', 'Tous'], ['draft', 'En préparation'], ['open', 'Suivis par le client'], ['closed', 'Terminés']]} /></div>
      <Panel>
        {data?.items.length && !error ? (
          <>
            <DataTable rows={data.items} columns={[
              { label: 'Projet', cell: (p) => <Link href={`/admin/projets/${p.id}`} className="font-semibold text-ember underline underline-offset-4">{p.title}</Link> },
              { label: 'Client', cell: (p) => <Link href={`/admin/prospects/${p.lead.id}`} className="hover:underline">{p.lead.name}{p.lead.company && `, ${p.lead.company}`}</Link> },
              { label: 'Étapes terminées', cell: (p) => <span className="tabular-nums">{p.steps.filter((s) => s.status === 'DONE').length} sur {p.steps.length}</span> },
              { label: 'État', cell: state },
              { label: 'Mis à jour', cell: (p) => day(p.updatedAt) },
            ]} />
            <Pager page={page} total={data.total} go={setPage} />
          </>
        ) : <State error={error} loading={loading} empty="Aucun projet ici. Ouvrez un devis accepté, puis choisissez « Créer le projet »." retry={reload} />}
      </Panel>
    </>
  );
}
