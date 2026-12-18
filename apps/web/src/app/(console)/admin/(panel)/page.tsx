'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Badge, Bars, PageTitle, Panel, State, small, useAction } from '@/components/admin/ui';
import { ButtonLink } from '@/components/ui/button';
import { day, dayTime, longDay, SOURCES, type Status } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

interface Person { id: string; name: string; company: string | null }
interface Period { leads: number; diagnostics: number; appointments: number; won: number }
interface Dashboard {
  todo: { newLeads: number; toConfirm: number; unread: number };
  tasks: { id: string; title: string; dueAt: string; lead: Person }[];
  upcoming: { id: string; topic: string | null; location: string | null; slot: { startsAt: string }; lead: Person }[];
  current: Period; previous: Period;
  recent: (Person & { source: string; status: Status; createdAt: string })[];
  bySource: Record<string, number>; byCampaign: Record<string, number>;
}

const FIGURES: [keyof Period, string][] = [['leads', 'Nouveaux prospects'], ['diagnostics', 'Diagnostics remplis'], ['appointments', 'Rendez-vous demandés'], ['won', 'Clients gagnés']];

export default function DashboardPage() {
  const { call } = useAuth();
  const { data: d, error, loading, reload } = useApi<Dashboard>('/admin/dashboard');
  const { busy, run } = useAction();
  if (!d) return <><PageTitle title="Tableau de bord" /><Panel><State error={error} loading={loading} retry={reload} /></Panel></>;

  const todo: [number, string, string][] = [
    [d.todo.newLeads, 'Nouveaux prospects à contacter', '/admin/prospects'],
    [d.todo.toConfirm, 'Rendez-vous à confirmer', '/admin/rendez-vous'],
    [d.todo.unread, 'Messages non lus', '/admin/messages'],
  ];
  return (
    <>
      <PageTitle title="Tableau de bord" text={`${longDay(new Date().toISOString())}, heure du Bénin`}><ButtonLink href="/admin/creneaux" variant="dark" className={small}>Ouvrir des créneaux</ButtonLink></PageTitle>

      <div className="grid gap-4 md:grid-cols-3">
        {todo.map(([n, label, href]) => (
          <Link key={href} href={href} className={cn('flex items-center gap-4 rounded-2xl border px-5 py-5', n ? 'border-night bg-night text-mist hover:bg-night-2' : 'border-line bg-white text-steel hover:border-steel')}>
            <span className={cn('font-display text-[38px] font-bold leading-none tabular-nums', n > 0 && 'text-flame')}>{n}</span><span className="flex-1 text-[15.5px] font-medium leading-snug">{label}</span><ArrowRight size={18} />
          </Link>
        ))}
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
        <Panel title="Rappels du jour et en retard">
          {d.tasks.length ? <ul className="divide-y divide-line">{d.tasks.map((t) => (
            <li key={t.id} className="flex items-center gap-4 px-5 py-3.5">
              <div className="min-w-0 flex-1"><p className="break-words text-[15.5px] font-medium">{t.title}</p><p className="text-[14.5px] text-steel"><Link href={`/admin/prospects/${t.lead.id}`} className="font-medium text-ember underline underline-offset-4">{t.lead.name}</Link>, {dayTime(t.dueAt)}</p></div>
              <button type="button" disabled={busy} onClick={() => void run(() => call(`/admin/tasks/${t.id}`, { method: 'PATCH', body: { done: true } }), 'Rappel terminé').then(reload)} className="min-h-11 shrink-0 rounded-lg border border-line px-4 text-[14.5px] font-semibold hover:border-night">Fait</button>
            </li>))}</ul> : <p className="px-5 py-6 text-[15px] text-steel">Aucun rappel à traiter. Ajoutez-en depuis la fiche d’un prospect.</p>}
        </Panel>
        <Panel title="Prochains rendez-vous">
          {d.upcoming.length ? <ul className="divide-y divide-line">{d.upcoming.map((a) => (
            <li key={a.id} className="px-5 py-3.5"><p className="text-[15.5px] font-medium">{dayTime(a.slot.startsAt)}</p><p className="break-words text-[14.5px] text-steel"><Link href={`/admin/prospects/${a.lead.id}`} className="font-medium text-ember underline underline-offset-4">{a.lead.name}</Link>{a.topic && `, ${a.topic}`}{a.location && `, ${a.location}`}</p></li>))}</ul> : <p className="px-5 py-6 text-[15px] text-steel">Aucun rendez-vous confirmé à venir.</p>}
        </Panel>
      </div>

      <h2 className="mb-4 mt-10 text-[22px] font-bold tracking-tight">Les 30 derniers jours</h2>
      <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-white lg:grid-cols-4">
        {FIGURES.map(([k, label]) => (
          <div key={k} className="flex flex-col-reverse justify-end gap-1 px-5 py-5"><dt className="text-[15px] text-steel">{label}<span className="block text-[14px]">{d.previous[k]} sur les 30 jours d’avant</span></dt><dd className="font-display text-[34px] font-bold leading-none tabular-nums">{d.current[k]}</dd></div>
        ))}
      </dl>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-3">
        <Panel title="Derniers prospects">
          {d.recent.length ? <ul className="divide-y divide-line">{d.recent.map((l) => (
            <li key={l.id}><Link href={`/admin/prospects/${l.id}`} className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-mist"><span className="min-w-0"><span className="block truncate text-[15.5px] font-medium">{l.name}</span><span className="block truncate text-[14px] text-steel">{SOURCES[l.source] ?? l.source}, {day(l.createdAt)}</span></span><Badge status={l.status} /></Link></li>))}</ul> : <p className="px-5 py-6 text-[15px] text-steel">Les personnes qui remplissent un formulaire du site apparaîtront ici.</p>}
        </Panel>
        <Panel title="Par formulaire"><Bars empty="Aucun prospect sur les 30 derniers jours." data={Object.entries(d.bySource).map(([k, n]) => [SOURCES[k] ?? k, n])} /></Panel>
        <Panel title="Par publicité"><Bars empty="Aucun prospect sur les 30 derniers jours." data={Object.entries(d.byCampaign)} /></Panel>
      </div>
    </>
  );
}
