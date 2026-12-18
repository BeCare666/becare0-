'use client';

import { X } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { field, PageTitle, Panel, State, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { beninDay, beninIso, hour, longDay, type Slot } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

type AdminSlot = Slot & { appointment: { id: string; lead: { id: string; name: string } } | null };
const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const DAY = 86_400_000;
/** Limite de l'API pour un envoi. */
const MAX = 500;
const HOUR = /^([01]?\d|2[0-3]):[0-5]\d$/;
const label = 'block text-[15px] font-medium';
const input = cn(field, 'mt-1.5 font-normal');

export default function SlotsPage() {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const { data, error, loading, reload } = useApi<AdminSlot[]>('/admin/slots');
  const [from, setFrom] = useState(() => beninDay(Date.now() + DAY));
  const [to, setTo] = useState(() => beninDay(Date.now() + 14 * DAY));
  const [days, setDays] = useState([0, 1, 2, 3, 4]);
  const [times, setTimes] = useState('');
  const [minutes, setMinutes] = useState(30);

  const wrong = times.split(/[,;\s]+/).filter((t) => t && !HOUR.test(t));
  const series = useMemo(() => {
    const hours = [...new Set(times.split(/[,;\s]+/).filter((t) => HOUR.test(t)).map((t) => t.padStart(5, '0')))];
    const list: { startsAt: string; endsAt: string }[] = [];
    if (!from || !to || !hours.length) return list;
    for (let d = Date.parse(`${from}T12:00:00Z`); d <= Date.parse(`${to}T12:00:00Z`) && list.length <= MAX; d += DAY) {
      if (!days.includes((new Date(d).getUTCDay() + 6) % 7)) continue; // 0 = lundi
      for (const h of hours) {
        const startsAt = beninIso(new Date(d).toISOString().slice(0, 10), h);
        if (new Date(startsAt) > new Date()) list.push({ startsAt, endsAt: new Date(+new Date(startsAt) + minutes * 60_000).toISOString() });
      }
    }
    return list;
  }, [from, to, days, times, minutes]);

  const byDay = new Map<string, AdminSlot[]>();
  for (const s of data ?? []) byDay.set(longDay(s.startsAt), [...(byDay.get(longDay(s.startsAt)) ?? []), s]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const { created } = await call<{ created: number }>('/admin/slots', { body: { slots: series } });
      await reload();
      if (!created) throw new Error('Ces créneaux étaient déjà ouverts');
    }, 'Créneaux ouverts');
  };
  return (
    <>
      <PageTitle title="Créneaux" text="Les heures proposées aux visiteurs sur la page Rendez-vous, à l’heure du Bénin." />
      <div className="grid items-start gap-6 xl:grid-cols-[25rem_minmax(0,1fr)]">
        <Panel title="Ouvrir des créneaux">
          <form onSubmit={submit} className="space-y-5 p-5">
            <div className="grid grid-cols-2 gap-3">
              <label className={label}>Du<input type="date" required min={beninDay()} value={from} onChange={(e) => setFrom(e.target.value)} className={input} /></label>
              <label className={label}>Au<input type="date" required min={from} value={to} onChange={(e) => setTo(e.target.value)} className={input} /></label>
            </div>
            <fieldset><legend className={label}>Jours</legend><div className="mt-1.5 grid grid-cols-7 gap-1.5">{DAYS.map((d, i) => <button key={d} type="button" aria-pressed={days.includes(i)} onClick={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i])} className={cn('min-h-11 rounded-lg border text-[14px] font-semibold', days.includes(i) ? 'border-night bg-night text-mist' : 'border-steel/50 text-steel')}>{d}</button>)}</div></fieldset>
            <div>
              <label className={label}>Heures de début<input required value={times} onChange={(e) => setTimes(e.target.value)} placeholder="09:00, 10:30, 15:00" aria-describedby="hours-help" className={input} /></label>
              <p id="hours-help" className={cn('mt-1.5 text-[14px]', wrong.length ? 'font-semibold text-ember' : 'text-steel')}>{wrong.length ? `Heure non comprise : ${wrong.join(', ')}` : 'Séparées par des virgules.'}</p>
            </div>
            <label className={label}>Durée<select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={input}>{[15, 20, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></label>
            {series.length > MAX && <p role="alert" className="text-[14.5px] font-semibold text-ember">{MAX} créneaux au maximum en une fois. Réduisez la période.</p>}
            <button type="submit" disabled={busy || !series.length || series.length > MAX || !!wrong.length} className={buttonClass('primary', 'w-full')}>{series.length ? `Ouvrir ${Math.min(series.length, MAX)} créneau${series.length > 1 ? 'x' : ''}` : 'Ouvrir les créneaux'}</button>
          </form>
        </Panel>
        <Panel title="Créneaux à venir">
          {data?.length && !error ? <ul className="divide-y divide-line">{[...byDay].map(([name, list]) => (
            <li key={name} className="px-5 py-4"><h3 className="font-sans text-[15.5px] font-semibold first-letter:uppercase">{name}</h3>
              <ul className="mt-3 flex flex-wrap gap-2">{list.map((s) => s.appointment
                ? <li key={s.id}><Link href={`/admin/prospects/${s.appointment.lead.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-night px-3.5 text-[15px] text-mist hover:bg-night-2"><b className="tabular-nums">{hour(s.startsAt)}</b> {s.appointment.lead.name}</Link></li>
                : <li key={s.id} className="inline-flex min-h-11 items-center rounded-lg border border-line pl-3.5 text-[15px] font-medium tabular-nums">{hour(s.startsAt)}<button type="button" disabled={busy} aria-label={`Fermer le créneau de ${hour(s.startsAt)}, ${name}`} onClick={() => void run(async () => { await call(`/admin/slots/${s.id}`, { method: 'DELETE' }); await reload(); }, 'Créneau fermé')} className="grid h-11 w-11 place-items-center rounded-lg text-steel hover:text-ember"><X size={16} /></button></li>)}</ul>
            </li>))}</ul> : <State error={error} loading={loading} empty="Aucun créneau ouvert. Les visiteurs sont invités à écrire leurs disponibilités." retry={reload} />}
        </Panel>
      </div>
    </>
  );
}
