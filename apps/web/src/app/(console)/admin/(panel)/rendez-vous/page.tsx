'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Badge, Dialog, field, PageTitle, Pager, Panel, small, State, Tabs, useAction, useToast } from '@/components/admin/ui';
import { buttonClass, ButtonLink } from '@/components/ui/button';
import { APPOINTMENTS, beninDay, beninIso, day, dayTime, hour, type AppointmentStatus, type Paged, type Slot } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

interface Row { id: string; topic: string | null; message: string | null; location: string | null; status: AppointmentStatus; createdAt: string; slot: Slot | null; lead: { id: string; name: string; email: string; phone: string | null; company: string | null } }
interface Editing { row: Row; date: string; time: string; minutes: number; location: string }
const label = 'block text-[15px] font-medium';
const input = cn(field, 'mt-1.5 font-normal');

export default function AppointmentsPage() {
  const { call } = useAuth();
  const toast = useToast();
  const { busy, run } = useAction();
  const [status, setStatus] = useState<AppointmentStatus | ''>('REQUESTED');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApi<Paged<Row>>(`/admin/appointments?status=${status}&page=${page}`);
  const [edit, setEdit] = useState<Editing | null>(null);
  const [cancel, setCancel] = useState<Row | null>(null);

  const send = (row: Row, body: object, done: string) => run(async () => {
    const r = await call<{ emailed: boolean | null }>(`/admin/appointments/${row.id}`, { method: 'PATCH', body });
    if (r.emailed === false) toast(`${done}, mais l’email n’est pas parti. Prévenez ${row.lead.name} vous-même.`, true);
    else toast(r.emailed ? `${done}. Email envoyé à ${row.lead.name}.` : done);
    await reload();
  });
  const open = (row: Row) => setEdit({
    row, location: row.location ?? '',
    date: row.slot ? beninDay(row.slot.startsAt) : '', time: row.slot ? hour(row.slot.startsAt) : '',
    minutes: row.slot ? (+new Date(row.slot.endsAt) - +new Date(row.slot.startsAt)) / 60_000 : 30,
  });

  return (
    <>
      <PageTitle title="Rendez-vous" text="Toutes les heures sont à l’heure du Bénin."><ButtonLink href="/admin/creneaux" variant="dark" className={small}>Gérer les créneaux</ButtonLink></PageTitle>
      <div className="mb-5"><Tabs label="Statut" value={status} set={(v) => { setStatus(v); setPage(1); }} options={[...(Object.entries(APPOINTMENTS) as [AppointmentStatus, string][]), ['', 'Tous']]} /></div>
      <Panel>
        {data?.items.length && !error ? (
          <>
            <ul className="divide-y divide-line">
              {data.items.map((a) => (
                <li key={a.id} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 px-5 py-5">
                  <div className="min-w-0 flex-1 basis-72">
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[17px] font-semibold">{a.slot ? dayTime(a.slot.startsAt) : a.status === 'CANCELLED' ? 'Date libérée' : 'Date à proposer'} <Badge status={a.status} /></p>
                    <p className="mt-1 break-words text-[15.5px]"><Link href={`/admin/prospects/${a.lead.id}`} className="font-medium text-ember underline underline-offset-4">{a.lead.name}</Link>{a.lead.company && `, ${a.lead.company}`}{a.topic && `, ${a.topic}`}</p>
                    {a.location && <p className="mt-1 break-all text-[15px] text-steel">{a.location}</p>}
                    {a.message && <p className="mt-2 whitespace-pre-line break-words text-[15px] leading-relaxed text-steel">{a.message}</p>}
                    <p className="mt-2 text-[14px] text-steel">Demandé le {day(a.createdAt)}</p>
                  </div>
                  {(a.status === 'REQUESTED' || a.status === 'CONFIRMED') && (
                    <div className="flex flex-wrap gap-2.5">
                      <button type="button" onClick={() => open(a)} className={buttonClass(a.status === 'REQUESTED' ? 'primary' : 'outline', small)}>{a.status === 'REQUESTED' ? 'Confirmer' : 'Modifier'}</button>
                      {a.status === 'CONFIRMED' && <button type="button" disabled={busy} onClick={() => void send(a, { status: 'DONE' }, 'Rendez-vous terminé')} className={buttonClass('dark', small)}>Terminé</button>}
                      <button type="button" onClick={() => setCancel(a)} className={buttonClass('outline', small)}>Annuler</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <Pager page={page} total={data.total} go={setPage} />
          </>
        ) : <State error={error} loading={loading} empty="Aucun rendez-vous ici." retry={reload} />}
      </Panel>

      <Dialog open={!!edit} onClose={() => setEdit(null)} title={edit?.row.status === 'CONFIRMED' ? 'Modifier le rendez-vous' : 'Confirmer le rendez-vous'}>
        {edit && <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (await send(edit.row, { status: 'CONFIRMED', startsAt: beninIso(edit.date, edit.time), minutes: edit.minutes, location: edit.location }, 'Rendez-vous enregistré')) setEdit(null); }}>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>Date<input type="date" required min={beninDay()} value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} className={input} /></label>
            <label className={label}>Heure (Bénin)<input type="time" required value={edit.time} onChange={(e) => setEdit({ ...edit, time: e.target.value })} className={input} /></label>
          </div>
          <label className={label}>Durée en minutes<input type="number" required min={10} max={480} value={edit.minutes} onChange={(e) => setEdit({ ...edit, minutes: Number(e.target.value) })} className={input} /></label>
          <label className={label}>Lien de visio, téléphone ou adresse<input maxLength={300} value={edit.location} onChange={(e) => setEdit({ ...edit, location: e.target.value })} className={input} /></label>
          <p className="text-[14.5px] leading-relaxed text-steel">{edit.row.lead.name} reçoit un email avec la date et le lieu, dans sa langue.</p>
          <button type="submit" disabled={busy} className={buttonClass('primary', 'w-full')}>{edit.row.status === 'CONFIRMED' ? 'Enregistrer' : 'Confirmer et prévenir'}</button>
        </form>}
      </Dialog>
      <Dialog open={!!cancel} onClose={() => setCancel(null)} title={'Annuler ce rendez-vous ?'}>
        {cancel && <><p className="text-[15.5px] leading-relaxed">{cancel.lead.name} reçoit un email d’annulation avec un lien pour choisir une autre date. Le créneau redevient libre.</p>
          <div className="mt-6 flex flex-wrap justify-end gap-3"><button type="button" onClick={() => setCancel(null)} className={buttonClass('outline', small)}>Garder</button><button type="button" disabled={busy} onClick={async () => { if (await send(cancel, { status: 'CANCELLED' }, 'Rendez-vous annulé')) setCancel(null); }} className={buttonClass('primary', small)}>Annuler le rendez-vous</button></div></>}
      </Dialog>
    </>
  );
}
