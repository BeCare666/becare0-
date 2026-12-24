'use client';

import Link from 'next/link';
import { useState } from 'react';
import { PageTitle, Pager, Panel, Pill, small, State, Tabs, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { APPLICATIONS, day, type ApplicationStatus, type Paged } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/use-api';

interface Row { id: string; programTitle: string; message: string; status: ApplicationStatus; createdAt: string; lead: { id: string; name: string; company: string | null; email: string; phone: string | null } }

export default function ApplicationsPage() {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [status, setStatus] = useState<ApplicationStatus | ''>('PENDING');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<Paged<Row>>(`/admin/program-applications?status=${status}&page=${page}`);
  const set = (r: Row, s: ApplicationStatus, done: string) => run(async () => { await call(`/admin/program-applications/${r.id}`, { method: 'PATCH', body: { status: s } }); await reload(); }, done);
  return (
    <>
      <PageTitle title="Candidatures" text="Les entreprises qui veulent rejoindre un programme. Accepter ou refuser n’envoie aucun email : acceptez, puis préparez le devis ; en cas de refus, écrivez vous-même à la personne." />
      <div className="mb-5"><Tabs label="Statut" value={status} set={(v) => { setStatus(v); setPage(1); }} options={[...(Object.entries(APPLICATIONS) as [ApplicationStatus, string][]), ['', 'Toutes']]} /></div>
      <Panel>
        {data?.items.length && !error ? (
          <>
            <ul className="divide-y divide-line">
              {data.items.map((r) => (
                <li key={r.id} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 px-5 py-5">
                  <div className="min-w-0 flex-1 basis-72">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[17px] font-semibold"><Link href={`/admin/prospects/${r.lead.id}`} className="text-ember underline underline-offset-4">{r.lead.name}</Link> <Pill status={r.status} label={APPLICATIONS[r.status]} /></p>
                    <p className="mt-1 break-words text-[15px] text-steel">{[r.lead.company, r.lead.email, r.lead.phone].filter(Boolean).join(' · ')}</p>
                    <p className="mt-2 whitespace-pre-line break-words text-[15px] leading-relaxed">{r.message}</p>
                    <p className="mt-2 text-[14px] text-steel">{r.programTitle} · reçue le {day(r.createdAt)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {r.status === 'PENDING' && <><button type="button" disabled={busy} onClick={() => void set(r, 'ACCEPTED', 'Candidature acceptée')} className={buttonClass('primary', small)}>Accepter</button>
                      <button type="button" disabled={busy} onClick={() => void set(r, 'REFUSED', 'Candidature refusée')} className={buttonClass('outline', small)}>Refuser</button></>}
                    {r.status === 'ACCEPTED' && <Link href={`/admin/devis/nouveau/${r.lead.id}?candidature=${r.id}`} className={buttonClass('primary', small)}>Préparer le devis</Link>}
                    {r.status !== 'PENDING' && <button type="button" disabled={busy} onClick={() => void set(r, 'PENDING', 'Candidature remise à étudier')} className={buttonClass('outline', small)}>Remettre à étudier</button>}
                  </div>
                </li>
              ))}
            </ul>
            <Pager page={page} total={data.total} go={setPage} />
          </>
        ) : <State error={error} loading={loading} empty="Aucune candidature ici." retry={reload} />}
      </Panel>
    </>
  );
}
