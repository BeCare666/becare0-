'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buttonClass, ButtonLink } from '@/components/ui/button';
import type { Dict } from '@/i18n';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useSite } from '@/lib/site-context';
import { track } from '@/lib/track';
import { ConsentAndError, isAudit, MessageField, PersonFields, SelectField, useFocusRef, useSubmit, useTopic, type FormText, type Topics } from './form-parts';

interface Slot { id: string; startsAt: string; endsAt: string }
/** Les rendez-vous sont à l'heure du Bénin, quel que soit l'endroit d'où l'on réserve. */
const TZ = 'Africa/Porto-Novo';
const DAYS_SHOWN = 8;
const dayKey = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(iso));

/** Choix d'un créneau libre. Sans créneau publié, la demande part quand même, avec les disponibilités du visiteur. */
export function Booking({ t, f, topics, preset }: { t: Dict['pages']['booking']; f: FormText; topics: string[]; preset: Topics }) {
  const { lang, href } = useSite();
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [day, setDay] = useState('');
  const [slotId, setSlotId] = useState('');
  const [allDays, setAllDays] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const focus = useFocusRef();
  const topic = useTopic(preset);
  const audit = useRef(false);

  // API injoignable : même parcours que « aucun créneau ». L'envoi signalera l'erreur si elle dure.
  const load = useCallback(() => { api<Slot[]>('/appointments/slots').then(setSlots, () => setSlots([])); }, []);
  useEffect(load, [load]);

  const fmt = (iso: string, o: Intl.DateTimeFormatOptions, timeZone: string | undefined = TZ) => new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-FR', { timeZone, ...o }).format(new Date(iso));
  const time = (iso: string, tz?: string) => fmt(iso, { hour: '2-digit', minute: '2-digit' }, tz);
  const days = useMemo(() => {
    const m = new Map<string, Slot[]>();
    for (const s of slots ?? []) { const k = dayKey(s.startsAt); m.set(k, [...(m.get(k) ?? []), s]); }
    return [...m];
  }, [slots]);
  const slot = slots?.find((s) => s.id === slotId);
  const long = slot ? `${fmt(slot.startsAt, { weekday: 'long', day: 'numeric', month: 'long' })}, ${time(slot.startsAt)} (${t.zone})` : '';
  const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const away = slot && time(slot.startsAt, here) !== time(slot.startsAt);

  const { busy, error, setError, submit } = useSubmit('/appointments', f, () => { setSent(long); track('booking'); if (audit.current) track('audit'); }, { text: t.taken, run: () => { setSlotId(''); load(); } });

  if (sent !== null) {
    return (
      <div className="rounded-2xl bg-fog p-8">
        <h2 ref={focus} tabIndex={-1} className="text-[28px] font-bold tracking-tight outline-none">{t.sentTitle}</h2>
        {sent && <p className="mt-3 text-[18px] font-semibold first-letter:uppercase">{sent}</p>}
        <p className="mt-3 text-[17px] leading-relaxed text-steel">{t.sentText}</p>
        <ButtonLink href={href('/')} variant="outline" className="mt-7">{t.home}</ButtonLink>
      </div>
    );
  }
  if (!slots) return <p role="status" className="text-[17px] text-steel">{t.loading}</p>;

  const open = days.find(([k]) => k === day)?.[1] ?? [];
  const chip = (on: boolean) => cn('min-h-12 rounded-xl border px-4 py-2 text-[16px] transition-colors', on ? 'border-night bg-night font-semibold text-mist' : 'border-line bg-white hover:border-night');
  return (
    <form method="post" className="space-y-12" onSubmit={(e) => {
      e.preventDefault();
      if (slots.length && !slotId) { setError(t.pick); return; }
      audit.current = isAudit(e.currentTarget, 'topic', preset);
      void submit(e.currentTarget, slotId ? { slotId } : {});
    }}>
      {slots.length > 0 ? (
        <section aria-labelledby="quand">
          <h2 id="quand" className="text-[28px] font-bold tracking-[-0.03em]">{t.when}</h2>
          <p className="mt-2 text-[16px] text-steel">{t.zoneNote}</p>
          <div role="group" aria-label={t.day} className="mt-6 flex flex-wrap gap-2.5">
            {(allDays ? days : days.slice(0, DAYS_SHOWN)).map(([k, list]) => (
              <button key={k} type="button" aria-pressed={k === day} onClick={() => { setDay(k); setSlotId(''); setError(''); }} className={chip(k === day)}>{fmt(list[0].startsAt, { weekday: 'short', day: 'numeric', month: 'short' })}</button>
            ))}
            {!allDays && days.length > DAYS_SHOWN && <button type="button" onClick={() => setAllDays(true)} className="min-h-12 px-3 text-[16px] font-semibold text-ember underline underline-offset-4">{t.moreDays}</button>}
          </div>
          {open.length > 0 && (
            <div role="group" aria-label={t.time} className="mt-6 flex flex-wrap gap-2.5 border-t border-line pt-6">
              {open.map((s) => <button key={s.id} type="button" aria-pressed={s.id === slotId} onClick={() => { setSlotId(s.id); setError(''); }} className={cn(chip(s.id === slotId), 'tabular-nums')}>{time(s.startsAt)}</button>)}
            </div>
          )}
          <p aria-live="polite" className="mt-5 text-[17px] font-semibold first-letter:uppercase empty:hidden">{long}{away && <span className="block font-normal text-steel">{t.local} {time(slot.startsAt, here)}</span>}</p>
        </section>
      ) : <p className="rounded-2xl bg-fog px-6 py-5 text-[17px] leading-relaxed">{t.noSlots}</p>}

      <section aria-labelledby="vous" className="space-y-6">
        <h2 id="vous" className="text-[28px] font-bold tracking-[-0.03em]">{t.you}</h2>
        <PersonFields t={f} />
        <SelectField t={f} name="topic" label={f.subject} choose={f.choose} options={topics} initial={topic} required />
        <MessageField t={f} label={slots.length ? t.message : t.availability} hint={slots.length ? t.messageHint : t.availabilityHint} required={!slots.length} max={3000} />
        <ConsentAndError t={f} error={error} />
        <button disabled={busy} className={buttonClass('primary', 'w-full sm:w-auto')}>{busy ? f.sending : t.submit}</button>
      </section>
    </form>
  );
}
