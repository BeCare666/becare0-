'use client';

import { Download, Paperclip, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { FILE_TYPES, MAX_BYTES, MAX_FILES, stepChange, type Entry, type FileRef, type StepStatus } from '@/lib/project';

export interface ThreadText {
  label: string; hint: string; attach: string; files: string; remove: string; send: string; sending: string; empty: string; download: string;
  tooBig: string; tooMany: string; status: Record<StepStatus, string>;
}
const size = (n: number, lang: string) => {
  const mb = n >= 1024 * 1024;
  return `${new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(Math.max(n / (mb ? 1024 * 1024 : 1024), 0.1))}\u00a0${lang === 'en' ? (mb ? 'MB' : 'KB') : mb ? 'Mo' : 'Ko'}`;
};

/** Message et pièces jointes. `send` renvoie un texte d'erreur, ou null quand c'est parti. */
export function Composer({ t, lang, send }: { t: ThreadText; lang: string; send: (form: FormData) => Promise<string | null> }) {
  const id = useId();
  const [body, setBody] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const add = (list: FileList | null) => {
    const next = [...files, ...(list ?? [])];
    const big = next.find((f) => f.size > MAX_BYTES);
    if (input.current) input.current.value = '';
    if (big) return setError(t.tooBig.replace('{name}', big.name));
    if (next.length > MAX_FILES) return setError(t.tooMany);
    setError('');
    setFiles(next);
  };
  const submit = async () => {
    const form = new FormData();
    if (body.trim()) form.append('body', body.trim());
    for (const f of files) form.append('files', f);
    setBusy(true);
    const problem = await send(form);
    setBusy(false);
    setError(problem ?? '');
    if (problem === null) { setBody(''); setFiles([]); }
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <label htmlFor={id} className="text-[16px] font-semibold">{t.label}</label>
      <textarea id={id} value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000} rows={4} aria-describedby={`${id}-hint`} className="mt-2 w-full rounded-xl border border-steel/60 bg-white px-4 py-3 text-[16px] leading-relaxed" />
      {files.length > 0 && (
        <ul aria-label={t.files} className="mt-2 space-y-1.5">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 rounded-lg bg-fog pl-3.5 text-[15px]">
              <span className="min-w-0 break-words py-2">{f.name} <span className="text-steel">{size(f.size, lang)}</span></span>
              <button type="button" disabled={busy} aria-label={`${t.remove} ${f.name}`} onClick={() => setFiles(files.filter((_, n) => n !== i))} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-line"><X size={17} /></button>
            </li>
          ))}
        </ul>
      )}
      <p id={`${id}-hint`} className="mt-2 text-[14.5px] text-steel">{t.hint}</p>
      <p role="alert" className={error ? 'mt-3 rounded-xl bg-flame/15 px-4 py-3 text-[15.5px] font-medium' : 'sr-only'}>{error}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button disabled={busy || (!body.trim() && !files.length)} className={buttonClass('dark')}>{busy ? t.sending : t.send}</button>
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className={buttonClass('outline')}><Paperclip size={17} /> {t.attach}</button>
        <input ref={input} type="file" multiple accept={FILE_TYPES} hidden onChange={(e) => add(e.target.files)} />
      </div>
    </form>
  );
}

/** Fil du projet, du plus récent au plus ancien. `mine` : côté du lecteur. */
export function Thread({ entries, t, lang, mine, when, download }: { entries: Entry[]; t: ThreadText; lang: string; mine: 'client' | 'team'; when: (iso: string) => string; download: (f: FileRef) => Promise<void> }) {
  const [loading, setLoading] = useState('');
  if (!entries.length) return <p className="text-[16px] leading-relaxed text-steel">{t.empty}</p>;
  return (
    <ol className="space-y-4">
      {entries.map((e) => {
        if (e.kind === 'STEP') {
          const s = stepChange(e.body);
          return <li key={e.id} className="text-[15px] leading-relaxed text-steel"><b className="font-semibold text-night">{s.title}</b> · {t.status[s.to]}<span className="block text-[14px]">{e.authorName}, {when(e.createdAt)}</span></li>;
        }
        const own = e.fromClient === (mine === 'client');
        return (
          <li key={e.id} className={cn('rounded-2xl p-4 sm:p-5', own ? 'bg-fog' : 'border border-line bg-white')}>
            <p className="text-[14.5px] text-steel"><b className="font-semibold text-night">{e.authorName}</b> · {when(e.createdAt)}</p>
            {e.body && <p className="mt-1.5 whitespace-pre-line break-words text-[16px] leading-relaxed">{e.body}</p>}
            {e.files.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {e.files.map((f) => (
                  <li key={f.id} className="max-w-full">
                    <button type="button" disabled={!!loading} onClick={async () => { setLoading(f.id); await download(f); setLoading(''); }}
                      className="flex min-h-11 max-w-full items-center gap-2 rounded-lg border border-night/25 bg-white px-3 text-left text-[15px] font-medium hover:border-night disabled:opacity-60">
                      <Download size={16} className="shrink-0" /><span className="sr-only">{t.download} </span><span className="min-w-0 break-words">{f.name}</span><span className="shrink-0 text-steel">{size(f.size, lang)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
