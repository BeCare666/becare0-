'use client';

import Link from 'next/link';
import { useState } from 'react';
import { DataTable, field, PageTitle, Pager, Panel, Pill, small, State } from '@/components/admin/ui';
import { ButtonLink } from '@/components/ui/button';
import { COMPANY_STATUSES, COUNTRIES, dayTime, EMAIL_CHECKS, type CompanyStatus, type Country, type EmailCheck, type Paged } from '@/lib/admin';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

interface Row { id: string; name: string; country: Country; city: string | null; email: string | null; emailCheck: EmailCheck; status: CompanyStatus; legalBasis: string | null; updatedAt: string; tasks: { dueAt: string; title: string }[] }
interface List extends Paged<Row> { counts: Partial<Record<CompanyStatus, number>>; due: number; incomplete: number }

export default function CompaniesPage() {
  const [status, setStatus] = useState<CompanyStatus | ''>('');
  const [country, setCountry] = useState('');
  const [q, setQ] = useState('');
  const [due, setDue] = useState(false);
  const [incomplete, setIncomplete] = useState(false);
  const [page, setPage] = useState(1);
  const query = new URLSearchParams({ status, country, q, due: due ? '1' : '', incomplete: incomplete ? '1' : '', page: String(page) }).toString();
  const { data, error, loading, reload } = useApi<List>(`/admin/companies?${query}`);
  const all = data ? Object.values(data.counts).reduce((a, b) => a + (b ?? 0), 0) : 0;
  const chip = (on: boolean) => cn('inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 text-[14.5px] font-medium', on ? 'border-night bg-night text-mist' : 'border-line bg-white hover:border-steel');
  return (
    <>
      <PageTitle title="Entreprises prospectées" text="Chaque email se prépare ici puis s’envoie depuis Gmail, une entreprise à la fois. Aucun envoi en masse.">
        <ButtonLink href="/admin/prospection/import" variant="outline" className={small}>Importer un fichier</ButtonLink>
        <ButtonLink href="/admin/prospection/nouvelle" variant="dark" className={small}>Ajouter une entreprise</ButtonLink>
      </PageTitle>

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Étape">
        <button type="button" aria-pressed={!status} onClick={() => { setStatus(''); setPage(1); }} className={chip(!status)}>Toutes <span className="tabular-nums opacity-70">{all}</span></button>
        {(Object.keys(COMPANY_STATUSES) as CompanyStatus[]).map((s) => (
          <button key={s} type="button" aria-pressed={status === s} onClick={() => { setStatus(s); setPage(1); }} className={chip(status === s)}>{COMPANY_STATUSES[s]} <span className="tabular-nums opacity-70">{data?.counts[s] ?? 0}</span></button>
        ))}
      </div>
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <label className="text-[14.5px] font-medium">Rechercher<input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Nom, email, ville, site…" className={cn(field, 'mt-1 w-72')} /></label>
        <label className="text-[14.5px] font-medium">Pays<select value={country} onChange={(e) => { setCountry(e.target.value); setPage(1); }} className={cn(field, 'mt-1 w-44')}><option value="">Tous</option>{Object.entries(COUNTRIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <button type="button" aria-pressed={due} onClick={() => { setDue(!due); setPage(1); }} className={chip(due)}>Rappels à traiter <span className="tabular-nums opacity-70">{data?.due ?? 0}</span></button>
        <button type="button" aria-pressed={incomplete} onClick={() => { setIncomplete(!incomplete); setPage(1); }} className={chip(incomplete)}>Adresse à compléter <span className="tabular-nums opacity-70">{data?.incomplete ?? 0}</span></button>
      </div>

      <Panel>
        {data?.items.length && !error ? (
          <>
            <DataTable rows={data.items} columns={[
              { label: 'Entreprise', cell: (c) => <Link href={`/admin/prospection/${c.id}`} className="font-semibold hover:underline">{c.name}<span className="block text-[14px] font-normal text-steel">{[c.city, COUNTRIES[c.country]].filter(Boolean).join(', ')}</span></Link> },
              { label: 'Adresse', cell: (c) => c.email ? <span className="break-all">{c.email}<span className="mt-1 block"><Pill status={c.emailCheck} label={EMAIL_CHECKS[c.emailCheck]} /></span></span> : <span className="text-steel">Aucune</span> },
              { label: 'Étape', cell: (c) => <Pill status={c.status} label={COMPANY_STATUSES[c.status]} /> },
              { label: 'Prochain rappel', cell: (c) => c.tasks[0] ? <span className={new Date(c.tasks[0].dueAt) < new Date() ? 'font-semibold text-ember' : ''}>{dayTime(c.tasks[0].dueAt)}<span className="block text-[14px] font-normal text-steel">{c.tasks[0].title}</span></span> : '—' },
              { label: 'Modifiée', cell: (c) => dayTime(c.updatedAt) },
            ]} />
            <Pager page={page} total={data.total} go={setPage} />
          </>
        ) : <State error={error} loading={loading} empty={q || status || country || due || incomplete ? 'Aucune entreprise pour ces filtres.' : 'Ajoutez une première entreprise, ou importez un fichier.'} retry={reload} />}
      </Panel>
    </>
  );
}
