'use client';

import { Check } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Composer, Thread } from '@/components/project/thread';
import { buttonClass } from '@/components/ui/button';
import type { Dict } from '@/i18n';
import { api, type ApiError } from '@/lib/api';
import { clientCall, closeSession, openSession } from '@/lib/client-space';
import { cn } from '@/lib/cn';
import { fcfa, longDate } from '@/lib/money';
import { saveFile, useLive, type Entry, type FileRef, type Step, type StepStatus } from '@/lib/project';
import { useSite } from '@/lib/site-context';
import { inputClass } from './form-parts';

type T = Dict['pages']['space'];
const title = 'font-display text-[32px] font-bold leading-tight tracking-tight sm:text-[40px]';
const h2 = 'text-[22px] font-bold tracking-tight';
const link = 'inline-flex min-h-11 items-center font-semibold text-ember underline underline-offset-4';

/** Le serveur répond en français : en anglais, l'erreur est choisie selon son type. */
const errorText = (e: unknown, t: T, lang: string) => {
  const { status, message } = e as ApiError;
  return status === 429 ? t.errors.many : status === 413 ? t.errors.size : status === 400 ? (lang === 'fr' && message ? message : t.errors.invalid) : t.errors.other;
};

/** Lecture avec la session du client : 401 = montrer la connexion, 404 = introuvable. */
function useClient<D>(path: string) {
  const [data, setData] = useState<D | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'login' | 'missing' | 'error'>('loading');
  const load = useCallback(async () => {
    try { setData(await clientCall<D>(path)); setState('ok'); } catch (e) {
      const s = (e as ApiError).status;
      setState(s === 401 ? 'login' : s === 404 ? 'missing' : 'error');
    }
  }, [path]);
  useEffect(() => { void load(); }, [load]);
  return { data, state, load };
}

/** Demande du lien de connexion. La réponse ne dit jamais si l'adresse est connue. */
function Login({ t }: { t: T }) {
  const { lang } = useSite();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (form: HTMLFormElement) => {
    setBusy(true);
    setError('');
    try { await api('/client/link', { body: { email: new FormData(form).get('email'), locale: lang } }); setSent(true); } catch (e) { setError(errorText(e, t, lang)); } finally { setBusy(false); }
  };
  return (
    <section className="max-w-xl">
      <h1 className={title}>{t.title}</h1>
      {sent ? <p role="status" className="mt-6 text-[18px] leading-relaxed">{t.sent}</p> : (
        <form className="mt-5" onSubmit={(e) => { e.preventDefault(); void submit(e.currentTarget); }}>
          <p className="text-[18px] leading-relaxed">{t.intro}</p>
          <label htmlFor="email" className="mt-8 block text-[15px] font-semibold">{t.email}</label>
          <input id="email" name="email" type="email" required autoComplete="email" maxLength={190} className={`${inputClass} h-12`} />
          <p role="alert" className={error ? 'mt-4 rounded-xl bg-flame/15 px-4 py-3 text-[16px] font-medium' : 'sr-only'}>{error}</p>
          <button disabled={busy} className={buttonClass('primary', 'mt-6')}>{t.ask}</button>
        </form>
      )}
    </section>
  );
}

/** Page du lien reçu par email. Il faut un clic : un robot qui ouvre les liens ne consomme pas la connexion. */
export function SpaceEntry({ token, t }: { token: string; t: T }) {
  const { href } = useSite();
  const router = useRouter();
  const [state, setState] = useState<'ready' | 'busy' | 'used' | 'error'>('ready');
  const open = async () => {
    setState('busy');
    try { await openSession(token); router.replace(href('/espace')); } catch (e) { setState((e as ApiError).status === 401 ? 'used' : 'error'); }
  };
  return (
    <section className="max-w-xl">
      <h1 className={title}>{t.title}</h1>
      <p role={state === 'used' || state === 'error' ? 'alert' : undefined} className="mt-5 text-[18px] leading-relaxed">{state === 'used' ? t.used : state === 'error' ? t.errors.other : t.enterText}</p>
      {state === 'used' ? <Link href={href('/espace')} className={buttonClass('dark', 'mt-8')}>{t.again}</Link>
        : <button type="button" disabled={state === 'busy'} onClick={() => void open()} className={buttonClass('primary', 'mt-8')}>{t.enter}</button>}
    </section>
  );
}

function Waiting({ state, t, load }: { state: 'loading' | 'login' | 'missing' | 'error' | 'ok'; t: T; load: () => Promise<void> }) {
  const { href } = useSite();
  if (state === 'login') return <Login t={t} />;
  if (state === 'missing') return <div role="alert"><p className="text-[18px]">{t.missing}</p><Link href={href('/espace')} className={cn(link, 'mt-4')}>{t.back}</Link></div>;
  if (state === 'error') return <div role="alert"><p className="text-[18px]">{t.errors.other}</p><button type="button" onClick={() => void load()} className={buttonClass('outline', 'mt-6')}>{t.retry}</button></div>;
  return <p role="status" className="text-[17px] text-steel">{t.loading}</p>;
}

interface Home {
  email: string;
  projects: { id: string; title: string; closedAt: string | null; steps: { title: string; status: StepStatus }[] }[];
  quotes: { number: string; title: string; total: number; status: 'SENT' | 'ACCEPTED' | 'PAID' | 'CANCELLED'; token: string }[];
  receipts: { receiptNo: string | null; amount: number; paidAt: string | null; token: string }[];
}

/** Une barre par étape, pour voir l'avancement d'un coup d'œil. Le texte à côté dit la même chose. */
const Progress = ({ steps }: { steps: { status: StepStatus }[] }) => (
  <div aria-hidden className="flex gap-1">{steps.map((s, i) => <span key={i} className={cn('h-2 flex-1 rounded-full', s.status === 'DONE' ? 'bg-night' : s.status === 'TODO' ? 'bg-line' : 'bg-flame')} />)}</div>
);
const count = (steps: { status: StepStatus }[], t: T) => t.progress.replace('{done}', String(steps.filter((s) => s.status === 'DONE').length)).replace('{total}', String(steps.length));

export function SpaceHome({ t }: { t: T }) {
  const { lang, href } = useSite();
  const { data, state, load } = useClient<Home>('/home');
  if (state !== 'ok' || !data) return <Waiting state={state} t={t} load={load} />;
  const row = 'flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3.5 text-[16px]';
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className={title}>{t.title}</h1><p className="mt-2 break-all text-[16px] text-steel">{data.email}</p></div>
        <button type="button" onClick={() => void closeSession().then(load, load)} className={buttonClass('outline')}>{t.logout}</button>
      </div>
      <section className="mt-10">
        <h2 className={h2}>{t.projects}</h2>
        <ul className="mt-4 grid gap-4 lg:grid-cols-2">
          {data.projects.map((p) => {
            const now = p.steps.find((s) => s.status === 'REVIEW') ?? p.steps.find((s) => s.status === 'DOING');
            return (
              <li key={p.id}>
                <Link href={href(`/espace/projets/${p.id}`)} className="block h-full rounded-2xl border border-line bg-white p-6 hover:border-night">
                  <h3 className="text-[21px] font-bold leading-snug tracking-tight">{p.title}</h3>
                  <p className="mb-2.5 mt-5 text-[15px] text-steel">{p.closedAt ? t.closed : count(p.steps, t)}</p>
                  <Progress steps={p.steps} />
                  {now && !p.closedAt && <p className="mt-4 text-[16px]"><b>{now.title}</b> · {t.status[now.status]}</p>}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <div className="mt-14 grid gap-12 lg:grid-cols-2">
        {data.quotes.length > 0 && <section><h2 className={h2}>{t.quotes}</h2><ul className="mt-4 divide-y divide-line border-y border-line">{data.quotes.map((q) => (
          <li key={q.number} className={row}><span className="min-w-0"><b className="tabular-nums">{q.number}</b> · {q.title}<span className="block text-[14.5px] text-steel">{fcfa(q.total, lang)} · {t.quoteStatus[q.status]}</span></span><Link href={href(`/devis/${q.token}`)} className={link}>{t.see}<span className="sr-only"> {q.number}</span></Link></li>
        ))}</ul></section>}
        {data.receipts.length > 0 && <section><h2 className={h2}>{t.receipts}</h2><ul className="mt-4 divide-y divide-line border-y border-line">{data.receipts.map((r) => (
          <li key={r.token} className={row}><span><b className="tabular-nums">{r.receiptNo}</b><span className="block text-[14.5px] text-steel">{fcfa(r.amount, lang)}{r.paidAt && ` · ${longDate(r.paidAt, lang)}`}</span></span><Link href={href(`/recu/${r.token}`)} className={link}>{t.see}<span className="sr-only"> {r.receiptNo}</span></Link></li>
        ))}</ul></section>}
      </div>
    </>
  );
}

interface Project { id: string; title: string; version: number; closedAt: string | null; steps: Step[]; entries: Entry[] }

/** Accord ou correction, en deux temps pour éviter un clic par erreur. */
function Answer({ step, t, send }: { step: Step; t: T; send: (body: { answer: 'approve' | 'change'; body?: string }) => Promise<string | null> }) {
  const [mode, setMode] = useState<'approve' | 'change' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (form: HTMLFormElement) => {
    const body = String(new FormData(form).get('body') ?? '').trim();
    setBusy(true);
    setError((await send({ answer: mode!, ...(body ? { body } : {}) })) ?? '');
    setBusy(false);
  };
  if (!mode) return (
    <div className="mt-4 flex flex-wrap gap-3">
      <button type="button" onClick={() => setMode('approve')} className={buttonClass('primary')}><Check size={18} /> {t.approve}</button>
      <button type="button" onClick={() => setMode('change')} className={buttonClass('outline')}>{t.change}</button>
    </div>
  );
  const change = mode === 'change';
  return (
    <form className="mt-4" onSubmit={(e) => { e.preventDefault(); void submit(e.currentTarget); }}>
      {change ? <>
        <label htmlFor={`fix-${step.id}`} className="text-[15px] font-semibold">{t.changeLabel}</label>
        <textarea id={`fix-${step.id}`} name="body" required autoFocus rows={4} maxLength={5000} className={`${inputClass} py-3 leading-relaxed`} />
      </> : <p className="text-[16px] leading-relaxed">{t.approveNote}</p>}
      <p role="alert" className={error ? 'mt-3 rounded-xl bg-flame/15 px-4 py-3 text-[15.5px] font-medium' : 'sr-only'}>{error}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button disabled={busy} className={buttonClass('primary')}>{change ? t.changeSend : t.approveConfirm}</button>
        <button type="button" disabled={busy} onClick={() => { setMode(null); setError(''); }} className={buttonClass('outline')}>{t.cancel}</button>
      </div>
    </form>
  );
}

export function SpaceProject({ id, t }: { id: string; t: T }) {
  const { lang, href } = useSite();
  const path = `/projects/${encodeURIComponent(id)}`;
  const { data: p, state, load } = useClient<Project>(path);
  const [fileError, setFileError] = useState('');
  useLive(p?.version, () => clientCall(`${path}/version`), load);
  if (!p || state === 'login' || state === 'missing') return <Waiting state={state} t={t} load={load} />;

  const when = (iso: string) => new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Africa/Porto-Novo', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  const act = async (url: string, body: unknown) => {
    try { await clientCall(url, { body }); } catch (e) { return errorText(e, t, lang); }
    await load();
    return null;
  };
  const download = async (f: FileRef) => {
    setFileError('');
    try { saveFile(await clientCall<Blob>(`${path}/files/${f.id}`, { blob: true }), f.name); } catch (e) { setFileError(errorText(e, t, lang)); }
  };
  return (
    <>
      <Link href={href('/espace')} className="inline-flex min-h-11 items-center text-[15px] font-semibold text-steel hover:text-night">{t.back}</Link>
      <h1 className={cn(title, 'mt-1')}>{p.title}</h1>
      <p className="mt-3 text-[17px] text-steel">{p.closedAt ? t.closed : `${count(p.steps, t)}. ${t.live}`}</p>

      <div className="mt-10 grid items-start gap-14 lg:grid-cols-2 lg:gap-16">
        <section>
          <h2 className={h2}>{t.steps}</h2>
          <ol className="mt-6">
            {p.steps.map((s, i) => (
              <li key={s.id} className="relative flex gap-4 pb-8 last:pb-0">
                {i < p.steps.length - 1 && <span aria-hidden className={cn('absolute bottom-0 left-[17px] top-9 w-0.5', s.status === 'DONE' ? 'bg-night' : 'bg-line')} />}
                <span aria-hidden className={cn('relative grid h-9 w-9 shrink-0 place-items-center rounded-full text-[15px] font-bold tabular-nums', s.status === 'DONE' ? 'bg-night text-mist' : s.status === 'TODO' ? 'border-2 border-line bg-white text-steel' : 'bg-flame text-night')}>{s.status === 'DONE' ? <Check size={18} /> : i + 1}</span>
                <div className={cn('min-w-0 flex-1', s.status === 'REVIEW' && 'rounded-2xl border-2 border-flame bg-white p-5')}>
                  <h3 className="text-[18.5px] font-bold leading-snug">{s.title}</h3>
                  <p className="mt-0.5 text-[15px] text-steel">{s.approvedAt ? `${t.approved} ${longDate(s.approvedAt, lang)}` : t.status[s.status]}{s.dueAt && s.status !== 'DONE' && ` · ${t.due} ${longDate(s.dueAt, lang)}`}</p>
                  {s.text && <p className="mt-2 whitespace-pre-line break-words text-[16px] leading-relaxed">{s.text}</p>}
                  {s.status === 'REVIEW' && <Answer step={s} t={t} send={(body) => act(`${path}/steps/${s.id}/answer`, body)} />}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className={h2}>{t.thread.title}</h2>
          <div className="mt-6"><Composer t={{ ...t.thread, status: t.status }} lang={lang} send={(form) => act(`${path}/messages`, form)} /></div>
          <p role="alert" className={fileError ? 'mt-6 rounded-xl bg-flame/15 px-4 py-3 text-[15.5px] font-medium' : 'sr-only'}>{fileError}</p>
          <div className="mt-8" aria-live="polite" aria-relevant="additions"><Thread entries={p.entries} t={{ ...t.thread, status: t.status }} lang={lang} mine="client" when={when} download={download} /></div>
        </section>
      </div>
    </>
  );
}
