'use client';

import { Mail, MessageCircle, Phone, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge, Dialog, field, PageTitle, Panel, Pill, small, State, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { beninDay, beninIso, campaignName, day, dayTime, DEEP_STATUSES, METHODS, money, publicLink, QUOTE_STATUSES, SOURCES, STATUSES, whatsapp, type AppointmentStatus, type Campaign, type DeepStatus, type Method, type QuoteStatus, type Slot, type Status } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

interface Lead {
  id: string; name: string; email: string; phone: string | null; company: string | null; sector: string | null; source: string; locale: string; status: Status; createdAt: string; campaign: Campaign | null;
  owner: { id: string } | null;
  events: { id: string; kind: string; body: string; authorName: string; createdAt: string }[];
  tasks: { id: string; title: string; dueAt: string; doneAt: string | null }[];
  diagnostics: { id: string; score: number; createdAt: string }[];
  appointments: { id: string; topic: string | null; message: string | null; status: AppointmentStatus; createdAt: string; slot: Slot | null }[];
  messages: { id: string; subject: string; message: string; createdAt: string }[];
  quotes: { id: string; number: string; title: string; total: number; status: QuoteStatus; createdAt: string }[];
  deepDiagnostics: { id: string; amount: number; status: DeepStatus; message: string | null; createdAt: string }[];
  payments: { id: string; label: string; amount: number; method: Method; receiptNo: string; paidAt: string; token: string }[];
}
const FIELDS = [['name', 'Nom'], ['email', 'Email'], ['phone', 'Téléphone'], ['company', 'Entreprise'], ['sector', 'Secteur']] as const;
type Form = Record<(typeof FIELDS)[number][0], string>;

/** « NEW>CONTACTED » devient « Nouveau → Contacté ». */
const moved = (body: string) => body.split('>').map((s) => STATUSES[s as Status] ?? s).join(' → ');
const contact = 'inline-flex min-h-11 items-center gap-2.5 break-all text-[15.5px] font-medium text-ember underline underline-offset-4';

export default function LeadPage() {
  const { id } = useParams<{ id: string }>();
  const { call, user } = useAuth();
  const router = useRouter();
  const { busy, run } = useAction();
  const { data: l, error, loading, reload } = useApi<Lead>(`/admin/leads/${id}`);
  const team = useApi<{ id: string; firstName: string; lastName: string | null }[]>('/admin/team');
  const [form, setForm] = useState<Form | null>(null);
  const [erasing, setErasing] = useState(false);
  const [note, setNote] = useState('');
  const [task, setTask] = useState({ title: '', date: beninDay(Date.now() + 86_400_000), time: '09:00' });
  const back = { href: '/admin/prospects', label: 'Prospects' };
  if (!l) return <><PageTitle title="Prospect" back={back} /><Panel><State error={error} loading={loading} retry={reload} /></Panel></>;

  const patch = (body: object, done: string) => run(async () => { await call(`/admin/leads/${id}`, { method: 'PATCH', body }); await reload(); }, done);
  const timeline = [
    ...l.events.map((e) => ({ id: e.id, at: e.createdAt, title: e.kind === 'NOTE' ? `Note de ${e.authorName}` : `${e.kind === 'STATUS' ? moved(e.body) : e.body}, par ${e.authorName}`, text: e.kind === 'NOTE' ? e.body : '', href: '' })),
    ...l.messages.map((m) => ({ id: m.id, at: m.createdAt, title: `Message reçu : ${m.subject}`, text: m.message, href: '' })),
    ...l.appointments.map((a) => ({ id: a.id, at: a.createdAt, title: `Rendez-vous demandé${a.topic ? ` : ${a.topic}` : ''}`, text: a.message ?? '', href: '' })),
    ...l.diagnostics.map((d) => ({ id: d.id, at: d.createdAt, title: `Diagnostic rempli : ${d.score}/100`, text: '', href: `/admin/diagnostics/${d.id}` })),
    ...l.deepDiagnostics.map((d) => ({ id: d.id, at: d.createdAt, title: `Diagnostic approfondi commandé : ${money(d.amount)}`, text: d.message ?? '', href: '/admin/diagnostics-approfondis' })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <PageTitle title={l.name} text={[l.company, l.sector].filter(Boolean).join(', ')} back={back}>
        <label className="flex items-center gap-2.5 text-[15px] font-medium">Étape
          <select value={l.status} disabled={busy} onChange={(e) => void patch({ status: e.target.value }, 'Étape modifiée')} className={cn(field, 'w-auto font-semibold')}>{Object.entries(STATUSES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        </label>
      </PageTitle>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Panel title="Ajouter une note">
            <form className="p-5" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call(`/admin/leads/${id}/notes`, { body: { body: note } }); setNote(''); await reload(); }, 'Note ajoutée'); }}>
              <textarea required rows={3} maxLength={5000} value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" placeholder="Ce qui a été dit, ce qu’il faut retenir. Visible par l’équipe seulement." className={cn(field, 'py-2.5')} />
              <button type="submit" disabled={busy || !note.trim()} className={buttonClass('dark', cn(small, 'mt-3'))}>Ajouter la note</button>
            </form>
          </Panel>
          <Panel title="Historique">
            <ol className="divide-y divide-line">
              {timeline.map((t) => (
                <li key={t.id} className="px-5 py-4">
                  <p className="break-words text-[15.5px] font-medium">{t.href ? <Link href={t.href} className="text-ember underline underline-offset-4">{t.title}</Link> : t.title}</p>
                  <p className="text-[14px] text-steel">{dayTime(t.at)}</p>
                  {t.text && <p className="mt-2 whitespace-pre-line break-words text-[15.5px] leading-relaxed">{t.text}</p>}
                </li>
              ))}
              <li className="px-5 py-4"><p className="text-[15.5px] font-medium">Arrivé par : {SOURCES[l.source] ?? l.source}</p><p className="text-[14px] text-steel">{dayTime(l.createdAt)}</p></li>
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Coordonnées" aside={<button type="button" onClick={() => setForm({ name: l.name, email: l.email, phone: l.phone ?? '', company: l.company ?? '', sector: l.sector ?? '' })} className="min-h-11 text-[14.5px] font-semibold text-ember">Modifier</button>}>
            <div className="flex flex-col items-start px-5 py-3">
              <a href={`mailto:${l.email}`} className={contact}><Mail size={17} className="shrink-0" /> {l.email}</a>
              {l.phone && <><a href={`tel:${l.phone.replace(/[^\d+]/g, '')}`} className={contact}><Phone size={17} className="shrink-0" /> {l.phone}</a><a href={whatsapp(l.phone)} target="_blank" rel="noopener" className={contact}><MessageCircle size={17} className="shrink-0" /> Écrire sur WhatsApp</a></>}
            </div>
            <dl className="space-y-2.5 border-t border-line px-5 py-4 text-[15px]">
              <div className="flex justify-between gap-4"><dt className="text-steel">Langue</dt><dd>{l.locale === 'en' ? 'Anglais' : 'Français'}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-steel">Publicité</dt><dd className="min-w-0 break-words text-right">{campaignName(l.campaign) || 'Aucune identifiée'}</dd></div>
              <div><dt className="mb-1.5 text-steel">Responsable</dt><dd><select aria-label="Responsable" value={l.owner?.id ?? ''} disabled={busy || !team.data} onChange={(e) => void patch({ ownerId: e.target.value || null }, 'Responsable modifié')} className={field}><option value="">Personne</option>{team.data?.map((u) => <option key={u.id} value={u.id}>{u.firstName} {u.lastName}</option>)}</select></dd></div>
            </dl>
          </Panel>

          <Panel title="Rappels">
            {!!l.tasks.length && <ul className="divide-y divide-line border-b border-line">{l.tasks.map((t) => (
              <li key={t.id} className="flex items-start gap-3 px-5 py-3">
                <input type="checkbox" id={t.id} checked={!!t.doneAt} disabled={busy} onChange={() => void run(async () => { await call(`/admin/tasks/${t.id}`, { method: 'PATCH', body: { done: !t.doneAt } }); await reload(); })} className="mt-1 h-5 w-5 shrink-0 accent-night" />
                <label htmlFor={t.id} className="min-w-0 flex-1 text-[15px]"><span className={cn('break-words font-medium', t.doneAt && 'text-steel line-through')}>{t.title}</span><span className={cn('block text-[14px]', !t.doneAt && new Date(t.dueAt) < new Date() ? 'font-semibold text-ember' : 'text-steel')}>{dayTime(t.dueAt)}</span></label>
                <button type="button" aria-label={`Supprimer le rappel ${t.title}`} disabled={busy} onClick={() => void run(async () => { await call(`/admin/tasks/${t.id}`, { method: 'DELETE' }); await reload(); }, 'Rappel supprimé')} className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-steel hover:bg-fog hover:text-night"><Trash2 size={16} /></button>
              </li>))}</ul>}
            <form className="space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call(`/admin/leads/${id}/tasks`, { body: { title: task.title, dueAt: beninIso(task.date, task.time) } }); setTask({ ...task, title: '' }); await reload(); }, 'Rappel ajouté'); }}>
              <input required minLength={2} maxLength={200} value={task.title} onChange={(e) => setTask({ ...task, title: e.target.value })} aria-label="À faire" placeholder="À faire, par exemple : rappeler" className={field} />
              <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3"><input type="date" required value={task.date} onChange={(e) => setTask({ ...task, date: e.target.value })} aria-label="Date du rappel" className={field} /><input type="time" required value={task.time} onChange={(e) => setTask({ ...task, time: e.target.value })} aria-label="Heure du rappel" className={field} /></div>
              <button type="submit" disabled={busy} className={buttonClass('dark', cn(small, 'w-full'))}>Ajouter le rappel</button>
            </form>
          </Panel>

          <Panel title="Devis" aside={<Link href={`/admin/devis/nouveau/${l.id}`} className="inline-flex min-h-11 items-center text-[14.5px] font-semibold text-ember">Nouveau devis</Link>}>
            {l.quotes.length ? <ul className="divide-y divide-line">{l.quotes.map((q) => (
              <li key={q.id}><Link href={`/admin/devis/${q.id}`} className="flex items-center justify-between gap-4 px-5 py-3.5 text-[15px] hover:bg-mist"><span className="min-w-0"><span className="block font-medium tabular-nums">{q.number} · {money(q.total)}</span><span className="block truncate text-[14px] text-steel">{q.title}</span></span><Pill status={q.status} label={QUOTE_STATUSES[q.status]} /></Link></li>
            ))}</ul> : <p className="px-5 py-4 text-[15px] text-steel">Aucun devis.</p>}
          </Panel>
          {!!l.deepDiagnostics.length && <Panel title="Diagnostic approfondi" aside={<Link href="/admin/diagnostics-approfondis" className="inline-flex min-h-11 items-center text-[14.5px] font-semibold text-ember">Gérer</Link>}><ul className="divide-y divide-line">{l.deepDiagnostics.map((d) => <li key={d.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-[15px]"><span>{day(d.createdAt)} · <span className="tabular-nums">{money(d.amount)}</span></span><Pill status={d.status} label={DEEP_STATUSES[d.status]} /></li>)}</ul></Panel>}
          {!!l.payments.length && <Panel title="Paiements reçus"><ul className="divide-y divide-line">{l.payments.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-[15px]"><span className="min-w-0"><span className="block font-medium tabular-nums">{money(p.amount)} · {METHODS[p.method]}</span><span className="block truncate text-[14px] text-steel">{day(p.paidAt)} · {p.label}</span></span><a href={publicLink(`/recu/${p.token}`, l.locale)} target="_blank" rel="noopener" className="inline-flex min-h-11 shrink-0 items-center font-semibold text-ember tabular-nums">{p.receiptNo}</a></li>
          ))}</ul></Panel>}
          {!!l.appointments.length && <Panel title="Rendez-vous" aside={<Link href="/admin/rendez-vous" className="inline-flex min-h-11 items-center text-[14.5px] font-semibold text-ember">Gérer</Link>}><ul className="divide-y divide-line">{l.appointments.map((a) => <li key={a.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-[15px]"><span>{a.slot ? dayTime(a.slot.startsAt) : `Demandé le ${day(a.createdAt)}`}</span><Badge status={a.status} /></li>)}</ul></Panel>}
          {user?.role === 'ADMIN' && <button type="button" onClick={() => setErasing(true)} className="inline-flex min-h-11 items-center gap-2 px-1 text-[14.5px] font-medium text-steel hover:text-ember"><Trash2 size={16} /> Effacer ce prospect et ses données</button>}
        </div>
      </div>

      <Dialog open={!!form} onClose={() => setForm(null)} title="Modifier les coordonnées">
        {form && <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (await patch(form, 'Coordonnées modifiées')) setForm(null); }}>
          {FIELDS.map(([k, label]) => <label key={k} className="block text-[15px] font-medium">{label}<input type={k === 'email' ? 'email' : k === 'phone' ? 'tel' : 'text'} required={k === 'name' || k === 'email'} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className={cn(field, 'mt-1.5 font-normal')} /></label>)}
          <button type="submit" disabled={busy} className={buttonClass('primary', 'w-full')}>Enregistrer</button>
        </form>}
      </Dialog>
      <Dialog open={erasing} onClose={() => setErasing(false)} title={`Effacer ${l.name} ?`}>
        <p className="text-[15.5px] leading-relaxed">Ses messages, diagnostics, rendez-vous, devis, notes et rappels seront effacés définitivement. Cette action ne peut pas être annulée. Un prospect qui a déjà payé ne peut pas être effacé : ses reçus doivent être conservés.</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={() => setErasing(false)} className={buttonClass('outline', small)}>Garder</button>
          <button type="button" disabled={busy} onClick={async () => { if (await run(() => call(`/admin/leads/${id}`, { method: 'DELETE' }), 'Prospect effacé')) router.replace('/admin/prospects'); }} className={buttonClass('primary', small)}>Effacer définitivement</button>
        </div>
      </Dialog>
    </>
  );
}
