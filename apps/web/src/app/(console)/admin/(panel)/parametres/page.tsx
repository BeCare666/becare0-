'use client';

import { useState } from 'react';
import { Dialog, field, PageTitle, Panel, Pill, small, State, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/use-api';

type L = 'fr' | 'en';
type Field = 'subject' | 'title' | 'body' | 'cta';
type Texts = Partial<Record<Field, string>>;
interface QText { question: string; options: string[]; action: string[] }
interface Email { key: string; label: string; note: string; fields: Field[]; original: Record<L, Texts>; saved: Partial<Record<L, Texts>> }
interface Question { id: string; axis: string; original: Record<L, QText>; saved: Partial<Record<L, Partial<QText>>> }
interface Settings { booking: { minLeadHours: number; default: number }; emails: Email[]; questions: Question[]; maxLength: Record<Field, number> }

const LANGS: [L, string][] = [['fr', 'Français'], ['en', 'Anglais']];
const FIELDS: Record<Field, string> = { subject: 'Objet', title: 'Titre', body: 'Texte', cta: 'Texte du bouton' };
const modified = (saved: object) => Object.values(saved).some((v) => v && Object.keys(v).length);

function Booking({ s, admin, reload }: { s: Settings; admin: boolean; reload: () => Promise<void> }) {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [hours, setHours] = useState(String(s.booking.minLeadHours));
  return (
    <Panel title="Rendez-vous">
      <form className="flex flex-wrap items-end gap-4 p-5" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call('/admin/settings/booking', { method: 'PUT', body: { minLeadHours: Number(hours) } }); await reload(); }, 'Délai enregistré'); }}>
        <label className="block text-[15px] font-medium">Délai minimum entre la demande et le rendez-vous, en heures
          <span className="block text-[14px] font-normal text-steel">Les créneaux plus proches ne sont pas proposés sur le site. Valeur de départ : {s.booking.default} heures.</span>
          <input type="number" required min={0} max={720} step={1} disabled={!admin} value={hours} onChange={(e) => setHours(e.target.value)} className={`${field} mt-1.5 w-40`} />
        </label>
        {admin && <button type="submit" disabled={busy} className={buttonClass('dark', small)}>Enregistrer</button>}
      </form>
    </Panel>
  );
}

function EmailEditor({ m, max, admin, close, reload }: { m: Email; max: Settings['maxLength']; admin: boolean; close: () => void; reload: () => Promise<void> }) {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const start = (l: L) => Object.fromEntries(m.fields.map((f) => [f, m.saved[l]?.[f] ?? m.original[l][f] ?? ''])) as Texts;
  const [t, setT] = useState<Record<L, Texts>>({ fr: start('fr'), en: start('en') });
  const save = () => run(async () => { await call('/admin/settings/emails', { method: 'PUT', body: { key: m.key, ...t } }); await reload(); close(); }, 'Email enregistré');
  const reset = () => run(async () => { await call('/admin/settings/reset', { body: { target: { kind: 'email', key: m.key } } }); await reload(); close(); }, 'Texte d’origine remis');
  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      {m.note && <p className="text-[15px] text-steel">{m.note}</p>}
      <div className="grid gap-6 md:grid-cols-2">
        {LANGS.map(([l, name]) => (
          <fieldset key={l} lang={l} className="space-y-4"><legend className="mb-2 text-[16px] font-bold">{name}</legend>
            {m.fields.map((f) => (
              <label key={f} className="block text-[15px] font-medium">{FIELDS[f]}
                {f === 'body'
                  ? <textarea rows={6} disabled={!admin} maxLength={max[f]} value={t[l][f] ?? ''} placeholder={m.original[l][f]} onChange={(e) => setT({ ...t, [l]: { ...t[l], [f]: e.target.value } })} className={`${field} mt-1.5 py-2.5`} />
                  : <input disabled={!admin} maxLength={max[f]} value={t[l][f] ?? ''} placeholder={m.original[l][f]} onChange={(e) => setT({ ...t, [l]: { ...t[l], [f]: e.target.value } })} className={`${field} mt-1.5`} />}
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      {admin && (
        <>
          <p className="text-[14.5px] text-steel">Une ligne vide sépare deux paragraphes. Un champ laissé vide reprend le texte d’origine.</p>
          <div className="flex flex-wrap gap-3"><button type="submit" disabled={busy} className={buttonClass('dark')}>Enregistrer</button>{modified(m.saved) && <button type="button" disabled={busy} onClick={() => void reset()} className={buttonClass('outline')}>Remettre le texte d’origine</button>}</div>
        </>
      )}
    </form>
  );
}

function QuestionEditor({ q, admin, close, reload }: { q: Question; admin: boolean; close: () => void; reload: () => Promise<void> }) {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const start = (l: L): QText => ({
    question: q.saved[l]?.question ?? q.original[l].question,
    options: q.original[l].options.map((o, i) => q.saved[l]?.options?.[i] ?? o),
    action: q.original[l].action.map((a, i) => q.saved[l]?.action?.[i] ?? a),
  });
  const [t, setT] = useState<Record<L, QText>>({ fr: start('fr'), en: start('en') });
  const put = (l: L, k: 'options' | 'action', i: number, v: string) => setT({ ...t, [l]: { ...t[l], [k]: t[l][k].map((x, j) => (j === i ? v : x)) } });
  const save = () => run(async () => { await call('/admin/settings/questions', { method: 'PUT', body: { id: q.id, ...t } }); await reload(); close(); }, 'Question enregistrée');
  const reset = () => run(async () => { await call('/admin/settings/reset', { body: { target: { kind: 'question', key: q.id } } }); await reload(); close(); }, 'Texte d’origine remis');
  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <p className="text-[15px] text-steel">Le barème ne change pas : la première réponse vaut 0 point, la dernière 3 points. Gardez-les dans cet ordre, de la moins avancée à la plus avancée. La piste d’action apparaît dans le résultat quand cette réponse fait partie des plus basses.</p>
      <div className="grid gap-6 md:grid-cols-2">
        {LANGS.map(([l, name]) => (
          <fieldset key={l} lang={l} className="space-y-4"><legend className="mb-2 text-[16px] font-bold">{name}</legend>
            <label className="block text-[15px] font-medium">Question<input disabled={!admin} maxLength={300} value={t[l].question} placeholder={q.original[l].question} onChange={(e) => setT({ ...t, [l]: { ...t[l], question: e.target.value } })} className={`${field} mt-1.5`} /></label>
            {t[l].options.map((o, i) => (
              <label key={i} className="block text-[15px] font-medium">Réponse {i + 1} <span className="font-normal text-steel">({i} point{i > 1 ? 's' : ''})</span><input disabled={!admin} maxLength={200} value={o} placeholder={q.original[l].options[i]} onChange={(e) => put(l, 'options', i, e.target.value)} className={`${field} mt-1.5`} /></label>
            ))}
            <label className="block text-[15px] font-medium">Piste d’action : titre<input disabled={!admin} maxLength={400} value={t[l].action[0]} placeholder={q.original[l].action[0]} onChange={(e) => put(l, 'action', 0, e.target.value)} className={`${field} mt-1.5`} /></label>
            <label className="block text-[15px] font-medium">Piste d’action : texte<textarea rows={4} disabled={!admin} maxLength={400} value={t[l].action[1]} placeholder={q.original[l].action[1]} onChange={(e) => put(l, 'action', 1, e.target.value)} className={`${field} mt-1.5 py-2.5`} /></label>
          </fieldset>
        ))}
      </div>
      {admin && (
        <>
          <p className="text-[14.5px] text-steel">Un champ laissé vide reprend le texte d’origine.</p>
          <div className="flex flex-wrap gap-3"><button type="submit" disabled={busy} className={buttonClass('dark')}>Enregistrer</button>{modified(q.saved) && <button type="button" disabled={busy} onClick={() => void reset()} className={buttonClass('outline')}>Remettre le texte d’origine</button>}</div>
        </>
      )}
    </form>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const admin = user?.role === 'ADMIN';
  const { data: s, error, loading, reload } = useApi<Settings>('/admin/settings');
  const [email, setEmail] = useState<string | null>(null);
  const [question, setQuestion] = useState<string | null>(null);
  const m = s?.emails.find((x) => x.key === email);
  const q = s?.questions.find((x) => x.id === question);
  const row = 'flex w-full items-center gap-4 px-5 py-3.5 text-left hover:bg-mist';
  return (
    <>
      <PageTitle title="Paramètres" text={admin ? 'Les textes sont modifiables en français et en anglais. Chaque modification est inscrite au journal.' : 'Lecture seule : seuls les administrateurs modifient les paramètres.'} />
      {!s ? <Panel><State error={error} loading={loading} retry={reload} /></Panel> : (
        <div className="space-y-6">
          <Booking key={s.booking.minLeadHours} s={s} admin={admin} reload={reload} />
          <Panel title="Emails envoyés aux visiteurs et clients">
            <ul className="divide-y divide-line">
              {s.emails.map((x) => (
                <li key={x.key}><button type="button" onClick={() => setEmail(x.key)} className={row}>
                  <span className="min-w-0 flex-1"><span className="block text-[15.5px] font-medium">{x.label}</span><span className="block truncate text-[14px] text-steel">{x.saved.fr?.subject ?? x.original.fr.subject}</span></span>
                  {modified(x.saved) && <Pill status="SENT" label="Modifié" />}
                </button></li>
              ))}
            </ul>
          </Panel>
          <Panel title="Questions du diagnostic gratuit">
            <ol className="divide-y divide-line">
              {s.questions.map((x, i) => (
                <li key={x.id}><button type="button" onClick={() => setQuestion(x.id)} className={row}>
                  <span className="w-6 shrink-0 text-[15px] tabular-nums text-steel">{i + 1}</span>
                  <span className="min-w-0 flex-1"><span className="block text-[15.5px] font-medium">{x.saved.fr?.question ?? x.original.fr.question}</span><span className="block text-[14px] text-steel">{x.axis}</span></span>
                  {modified(x.saved) && <Pill status="SENT" label="Modifié" />}
                </button></li>
              ))}
            </ol>
          </Panel>
        </div>
      )}
      <Dialog wide locked={admin} open={!!m} onClose={() => setEmail(null)} title={m?.label ?? ''}>{m && s && <EmailEditor key={m.key} m={m} max={s.maxLength} admin={admin} close={() => setEmail(null)} reload={reload} />}</Dialog>
      <Dialog wide locked={admin} open={!!q} onClose={() => setQuestion(null)} title={q ? `Question ${s!.questions.indexOf(q) + 1}` : ''}>{q && <QuestionEditor key={q.id} q={q} admin={admin} close={() => setQuestion(null)} reload={reload} />}</Dialog>
    </>
  );
}
