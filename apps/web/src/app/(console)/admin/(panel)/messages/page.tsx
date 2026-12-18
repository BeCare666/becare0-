'use client';

import { Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Dialog, PageTitle, Pager, Panel, small, State, Tabs, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { dayTime, type Paged } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

interface Row { id: string; name: string; email: string; subject: string; message: string; readAt: string | null; createdAt: string; lead: { id: string } | null }

export default function MessagesPage() {
  const { call, user } = useAuth();
  const { busy, run } = useAction();
  const [filter, setFilter] = useState<'unread' | 'all'>('all');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<Paged<Row>>(`/admin/messages?page=${page}${filter === 'unread' ? '&unread=1' : ''}`);
  const [removing, setRemoving] = useState<Row | null>(null);
  return (
    <>
      <PageTitle title="Messages" text="Les messages envoyés depuis la page Contact."><Tabs label="Filtre" value={filter} set={(v) => { setFilter(v); setPage(1); }} options={[['all', 'Tous'], ['unread', 'Non lus']]} /></PageTitle>
      <Panel>
        {data?.items.length && !error ? (
          <>
            <ul className="divide-y divide-line">{data.items.map((m) => (
              <li key={m.id} className="px-5 py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h2 className={cn('min-w-0 break-words font-sans text-[16.5px]', m.readAt ? 'font-medium' : 'font-bold')}>{!m.readAt && <span className="mr-2 rounded-md bg-flame px-2 py-0.5 text-[13px]">Non lu</span>}{m.subject}</h2><span className="text-[14px] text-steel">{dayTime(m.createdAt)}</span></div>
                <p className="mt-1 break-words text-[15px] text-steel">{m.lead ? <Link href={`/admin/prospects/${m.lead.id}`} className="font-medium text-ember underline underline-offset-4">{m.name}</Link> : m.name}, {m.email}</p>
                <p className="mt-3 max-w-3xl whitespace-pre-line break-words text-[15.5px] leading-relaxed">{m.message}</p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className={buttonClass('dark', small)}>Répondre par email</a>
                  <button type="button" disabled={busy} onClick={() => void run(async () => { await call(`/admin/messages/${m.id}`, { method: 'PATCH', body: { read: !m.readAt } }); await reload(); })} className={buttonClass('outline', small)}>{m.readAt ? 'Marquer non lu' : 'Marquer lu'}</button>
                  {user?.role === 'ADMIN' && <button type="button" aria-label={`Supprimer le message de ${m.name}`} onClick={() => setRemoving(m)} className={buttonClass('outline', small)}><Trash2 size={16} /></button>}
                </div>
              </li>))}</ul>
            <Pager page={page} total={data.total} go={setPage} />
          </>
        ) : <State error={error} loading={loading} empty={filter === 'unread' ? 'Tous les messages sont lus.' : 'Aucun message reçu pour le moment.'} retry={reload} />}
      </Panel>
      <Dialog open={!!removing} onClose={() => setRemoving(null)} title={'Supprimer ce message ?'}>
        {removing && <><p className="text-[15.5px] leading-relaxed">Le message de {removing.name} sera supprimé définitivement. Sa fiche de prospect est conservée.</p>
          <div className="mt-6 flex flex-wrap justify-end gap-3"><button type="button" onClick={() => setRemoving(null)} className={buttonClass('outline', small)}>Garder</button><button type="button" disabled={busy} onClick={async () => { if (await run(async () => { await call(`/admin/messages/${removing.id}`, { method: 'DELETE' }); await reload(); }, 'Message supprimé')) setRemoving(null); }} className={buttonClass('primary', small)}>Supprimer</button></div></>}
      </Dialog>
    </>
  );
}
