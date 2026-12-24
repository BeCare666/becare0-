'use client';

import { ArrowDown, ArrowUp, ExternalLink, Link2, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Markdown } from '@/components/site/markdown';
import { buttonClass } from '@/components/ui/button';
import { dayTime } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';
import { ImageField } from './image-field';
import { Dialog, field, Panel, small, State, useAction, useToast } from './ui';

export interface Field {
  key: string; label: string; max?: number; optional?: boolean; help?: string; min?: number;
  type?: 'text' | 'url' | 'long' | 'page' | 'number' | 'date' | 'check' | 'select' | 'image';
  rows?: number; options?: [string, string][];
}
export interface ContentConfig {
  /** Chemin de l'API, par exemple « figures » → /admin/figures. */
  path: string;
  title: string; text: string; add: string; edit: string; empty: string;
  common: Field[];
  /** Champs en deux langues, sans suffixe : « title » → titleFr et titleEn. */
  translated: Field[];
  headline: (row: Row) => string;
  detail: (row: Row) => string;
  /** Début de l'adresse publique : affiche « Voir » quand le contenu est publié. */
  publicPath?: string;
  /** Classé par date : pas d'ordre manuel. */
  dated?: true;
  /** Propose de copier le lien à mettre dans la publicité. */
  adLink?: true;
}
export type Row = { id: string; published: boolean; slug?: string } & Record<string, unknown>;
type Values = Record<string, string | boolean>;
interface Revision { id: string; data: Row; authorName: string; createdAt: string }

const str = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');

function FieldInput({ f, name, value, set }: { f: Field; name: string; value: string | boolean; set: (v: string | boolean) => void }) {
  const [preview, setPreview] = useState(false);
  if (f.type === 'check') return <label className="flex min-h-11 items-center gap-3 text-[15.5px] font-medium"><input type="checkbox" checked={!!value} onChange={(e) => set(e.target.checked)} className="h-5 w-5 accent-night" /> {f.label}</label>;
  const v = str(value);
  if (f.type === 'image') return <ImageField label={f.label} value={v} set={set} />;
  const long = f.type === 'long' || f.type === 'page';
  const props = { value: v, maxLength: f.max, 'aria-describedby': f.help ? `${name}-help` : undefined, className: cn(field, 'mt-1.5 font-normal', long && 'py-2.5 leading-relaxed') };
  const label = <>{f.label}{f.optional && <span className="font-normal text-steel"> (facultatif)</span>}</>;
  return (
    <div>
      {preview ? (
        <><p className="text-[15px] font-medium">{f.label}</p><div className="mt-1.5 max-h-96 overflow-y-auto rounded-lg border border-line bg-mist p-5"><Markdown text={v} lang={name.endsWith('En') ? 'en' : 'fr'} /></div></>
      ) : (
        <label className="block text-[15px] font-medium">{label}
          {long ? <textarea rows={f.rows ?? (f.type === 'page' ? 12 : 3)} {...props} onChange={(e) => set(e.target.value)} />
            : f.type === 'select' ? <select value={v} onChange={(e) => set(e.target.value)} className={props.className}>{f.options?.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
              : <input type={f.type ?? 'text'} {...(f.type === 'number' ? { min: f.min ?? 0, step: 1 } : {})} {...props} onChange={(e) => set(e.target.value)} />}
        </label>
      )}
      {f.type === 'page' && <button type="button" onClick={() => setPreview(!preview)} className="mt-1 min-h-10 text-[14.5px] font-semibold text-ember">{preview ? 'Revenir au texte' : 'Aperçu'}</button>}
      {f.help && !preview && <p id={`${name}-help`} className="mt-1 text-[14px] leading-relaxed text-steel">{f.help}</p>}
    </div>
  );
}

function History({ url, id, restore }: { url: string; id: string; restore: (row: Row) => void }) {
  const { data, error, loading, reload } = useApi<Revision[]>(`${url}/${id}/revisions`);
  if (!data?.length) return <State error={error} loading={loading} empty="Aucune version précédente." retry={reload} />;
  return <ul className="divide-y divide-line">{data.map((r) => <li key={r.id} className="flex items-center justify-between gap-4 py-3 text-[15px]"><span>{dayTime(r.createdAt)}<span className="block text-[14px] text-steel">Remplacée par {r.authorName}</span></span><button type="button" onClick={() => restore(r.data)} className={buttonClass('outline', small)}>Reprendre</button></li>)}</ul>;
}

/** Liste, formulaire bilingue, ordre, publication et versions d'un type de contenu, décrits par une configuration. */
export function ContentManager({ config }: { config: ContentConfig }) {
  const { call, user } = useAuth();
  const toast = useToast();
  const { busy, run } = useAction();
  const url = `/admin/${config.path}`;
  const { data, setData, error, loading, reload } = useApi<Row[]>(url);
  const [editing, setEditing] = useState<{ id: string | null; values: Values; version: number } | null>(null);
  const [history, setHistory] = useState(false);
  const [removing, setRemoving] = useState<Row | null>(null);
  const [lang, setLang] = useState<'Fr' | 'En'>('Fr');

  const all = [...config.common, ...config.translated.flatMap((f) => [{ ...f, key: `${f.key}Fr` }, { ...f, key: `${f.key}En` }])];
  const read = (row: Row | null): Values => ({ ...Object.fromEntries(all.map((f) => [f.key, f.type === 'check' ? !!row?.[f.key] : str(row?.[f.key]) || (f.type === 'select' ? f.options![0][0] : '')])), published: row?.published ?? false });
  const open = (row: Row | null) => { setLang('Fr'); setHistory(false); setEditing({ id: row?.id ?? null, values: read(row), version: 0 }); };
  const set = (key: string, v: string | boolean) => setEditing((e) => e && { ...e, values: { ...e.values, [key]: v } });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const ok = await run(async () => {
      await call(editing.id ? `${url}/${editing.id}` : url, { method: editing.id ? 'PUT' : 'POST', body: editing.values });
      await reload();
    }, editing.values.published ? 'Enregistré. Visible sur le site en une minute environ.' : 'Brouillon enregistré');
    if (ok) setEditing(null);
  };
  const move = (i: number, by: number) => {
    if (!data) return;
    const next = [...data];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    setData(next);
    void run(() => call(`${url}/order`, { method: 'PUT', body: { ids: next.map((r) => r.id) } })).then((ok) => { if (!ok) void reload(); });
  };
  const copy = async (row: Row) => {
    const link = `${window.location.origin}${config.publicPath}${row.slug}?utm_source=facebook&utm_campaign=${row.slug}`;
    try { await navigator.clipboard.writeText(link); toast('Lien copié. Remplacez « facebook » si la publicité est ailleurs.'); } catch { toast(link); }
  };
  const icon = 'grid h-11 w-11 place-items-center rounded-lg text-steel hover:bg-fog hover:text-night disabled:opacity-30 disabled:hover:bg-transparent';

  return (
    <>
      <div className="mb-4 flex justify-end"><button type="button" onClick={() => open(null)} className={buttonClass('primary', small)}><Plus size={17} /> {config.add}</button></div>
      <Panel>
        {data?.length && !error ? (
          <ul className="divide-y divide-line">
            {data.map((row, i) => (
              <li key={row.id} className="flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
                <div className="min-w-0 flex-1 basis-60"><p className="break-words text-[16px] font-semibold">{config.headline(row)}</p><p className="line-clamp-2 break-words text-[15px] text-steel">{config.detail(row)}</p></div>
                <span className={cn('rounded-md px-2 py-0.5 text-[13px] font-semibold', row.published ? 'bg-[#1F6B4A] text-white' : 'bg-fog text-steel')}>{row.published ? 'Publié' : 'Brouillon'}</span>
                <div className="flex flex-wrap items-center gap-1">
                  {!config.dated && <>
                    <button type="button" aria-label={`Monter ${config.headline(row)}`} disabled={busy || i === 0} onClick={() => move(i, -1)} className={icon}><ArrowUp size={17} /></button>
                    <button type="button" aria-label={`Descendre ${config.headline(row)}`} disabled={busy || i === data.length - 1} onClick={() => move(i, 1)} className={icon}><ArrowDown size={17} /></button>
                  </>}
                  {config.adLink && row.published && <button type="button" aria-label={`Copier le lien de ${config.headline(row)}`} title="Copier le lien pour la publicité" onClick={() => void copy(row)} className={icon}><Link2 size={17} /></button>}
                  {config.publicPath && row.published && <a href={`${config.publicPath}${row.slug}`} target="_blank" rel="noopener" aria-label={`Voir ${config.headline(row)} sur le site`} title="Voir sur le site" className={icon}><ExternalLink size={16} /></a>}
                  <button type="button" disabled={busy} onClick={() => void run(async () => { await call(`${url}/${row.id}`, { method: 'PUT', body: { ...read(row), published: !row.published } }); await reload(); }, row.published ? 'Retiré du site' : 'Publié')} className="min-h-11 rounded-lg px-3 text-[14.5px] font-semibold hover:bg-fog">{row.published ? 'Masquer' : 'Publier'}</button>
                  <button type="button" onClick={() => open(row)} className="min-h-11 rounded-lg px-3 text-[14.5px] font-semibold text-ember hover:bg-fog">Modifier</button>
                  {user?.role === 'ADMIN' && <button type="button" aria-label={`Supprimer ${config.headline(row)}`} onClick={() => setRemoving(row)} className={icon}><Trash2 size={16} /></button>}
                </div>
              </li>
            ))}
          </ul>
        ) : <State error={error} loading={loading} empty={config.empty} retry={reload} />}
      </Panel>

      <Dialog open={!!editing} onClose={() => setEditing(null)} title={history ? 'Versions précédentes' : editing?.id ? config.edit : config.add} wide locked>
        {editing && (history && editing.id ? (
          <>
            <History url={url} id={editing.id} restore={(row) => { setEditing({ id: editing.id, values: { ...read(row), published: editing.values.published }, version: editing.version + 1 }); setHistory(false); toast('Version reprise. Enregistrez pour l’appliquer.'); }} />
            <button type="button" onClick={() => setHistory(false)} className={buttonClass('outline', 'mt-5 w-full')}>Revenir au formulaire</button>
          </>
        ) : (
          <form key={editing.version} onSubmit={save} className="space-y-5">
            {config.common.map((f) => <FieldInput key={f.key} f={f} name={f.key} value={editing.values[f.key]} set={(v) => set(f.key, v)} />)}
            <div role="group" aria-label="Langue du texte" className="flex gap-1 rounded-xl bg-fog p-1">
              {(['Fr', 'En'] as const).map((l) => <button key={l} type="button" aria-pressed={l === lang} onClick={() => setLang(l)} className={cn('min-h-10 flex-1 rounded-lg text-[14.5px] font-semibold', l === lang ? 'bg-white' : 'text-steel')}>{l === 'Fr' ? 'Français' : 'Anglais'}</button>)}
            </div>
            {config.translated.map((f) => { const k = f.key + lang; return <FieldInput key={k} f={f} name={k} value={editing.values[k]} set={(v) => set(k, v)} />; })}
            <label className="flex min-h-11 items-center gap-3 text-[15.5px] font-medium"><input type="checkbox" checked={!!editing.values.published} onChange={(e) => set('published', e.target.checked)} className="h-5 w-5 accent-night" /> Publier sur le site</label>
            <button type="submit" disabled={busy} className={buttonClass('primary', 'w-full')}>Enregistrer</button>
            {editing.id && <button type="button" onClick={() => setHistory(true)} className="min-h-11 w-full text-[15px] font-semibold text-steel hover:text-night">Versions précédentes</button>}
          </form>
        ))}
      </Dialog>
      <Dialog open={!!removing} onClose={() => setRemoving(null)} title={'Supprimer définitivement ?'}>
        {removing && <><p className="break-words text-[15.5px] leading-relaxed">{config.headline(removing)} sera supprimé, avec ses versions précédentes. Pour le retirer du site sans le perdre, utilisez plutôt Masquer.</p>
          <div className="mt-6 flex flex-wrap justify-end gap-3"><button type="button" onClick={() => setRemoving(null)} className={buttonClass('outline', small)}>Garder</button><button type="button" disabled={busy} onClick={async () => { if (await run(async () => { await call(`${url}/${removing.id}`, { method: 'DELETE' }); await reload(); }, 'Supprimé')) setRemoving(null); }} className={buttonClass('primary', small)}>Supprimer</button></div></>}
      </Dialog>
    </>
  );
}
