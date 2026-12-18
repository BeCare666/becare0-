'use client';

import { ArrowDown, ArrowUp, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DataTable, Dialog, field, PageTitle, Panel, Pill, small, State, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { dayTime } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

type Key = 'site' | 'hunter' | 'snov' | 'apollo' | 'anymail';
interface Settings { enabled: boolean; hour: number; dailyTarget: number; enrichPerRun: number; providers: Key[] }
interface Provider { key: Key; label: string; note: string; ready: boolean; env: string[]; configured: boolean; pause: { until: string; reason: string } | null }
interface Search { id: string; name: string; naf: string; departments: string; sizes: string; category: string | null; service: string | null; active: boolean; nextPage: number; exhausted: boolean; totalFound: number | null; lastRunAt: string | null; _count: { companies: number } }
interface Run { id: string; trigger: 'AUTO' | 'MANUAL'; startedAt: string; finishedAt: string | null; examined: number; created: number; excluded: number; duplicates: number; enriched: number; emailsFound: number; log: string | null }
interface Item { key: string; label: string }
interface Status { settings: Settings; providers: Provider[]; searches: Search[]; runs: Run[]; running: string | null; toComplete: number; sizes: Record<string, string>; exclusions: Record<string, string>; categories: Item[]; services: Item[] }
interface Draft { id?: string; name: string; naf: string; departments: string; sizes: string[]; category: string; service: string; active: boolean }
interface Preview { total: number; sample: { siren: string; name: string; city: string | null; naf: string | null; url: string }[]; excluded: Record<string, number> }

const EMPTY: Draft = { name: '', naf: '', departments: '', sizes: [], category: '', service: '', active: true };
const label = 'block text-[15px] font-medium';

function SettingsForm({ s, providers, reload }: { s: Settings; providers: Provider[]; reload: () => Promise<void> }) {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [f, setF] = useState(s);
  const byKey = Object.fromEntries(providers.map((p) => [p.key, p]));
  const move = (i: number, d: number) => { const p = [...f.providers]; [p[i], p[i + d]] = [p[i + d], p[i]]; setF({ ...f, providers: p }); };
  return (
    <form className="space-y-6 p-5" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call('/admin/prospect-finder/settings', { method: 'PUT', body: f }); await reload(); }, 'Réglages enregistrés'); }}>
      <label className="flex min-h-11 items-center gap-2.5 text-[15.5px] font-semibold"><input type="checkbox" checked={f.enabled} onChange={(e) => setF({ ...f, enabled: e.target.checked })} className="h-5 w-5 accent-night" />Passage automatique chaque jour</label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className={label}>À partir de (heure du Bénin)<select value={f.hour} onChange={(e) => setF({ ...f, hour: Number(e.target.value) })} className={cn(field, 'mt-1.5')}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{h} h</option>)}</select></label>
        <label className={label}>Entreprises ajoutées par jour, au plus<input type="number" required min={1} max={5000} value={f.dailyTarget} onChange={(e) => setF({ ...f, dailyTarget: Number(e.target.value) })} className={cn(field, 'mt-1.5')} /></label>
        <label className={label}>Adresses cherchées par passage<input type="number" required min={0} max={1000} value={f.enrichPerRun} onChange={(e) => setF({ ...f, enrichPerRun: Number(e.target.value) })} className={cn(field, 'mt-1.5')} /></label>
      </div>
      <fieldset>
        <legend className="mb-2 text-[16px] font-bold">Services d’adresses, dans l’ordre</legend>
        <p className="mb-3 text-[14.5px] text-steel">Quand un service n’a plus de crédits ou n’est pas prêt, le suivant prend le relais. Le site de l’entreprise n’est lu que si son adresse web est connue : le registre ne la donne pas, Hunter la trouve à partir du nom.</p>
        <ol className="divide-y divide-line rounded-xl border border-line">
          {f.providers.map((k, i) => {
            const p = byKey[k];
            const state = !p.ready ? ['UNCHECKED', 'À brancher'] : !p.configured ? ['INVALID', `Clé manquante : ${p.env.join(', ')}`] : p.pause ? ['NO_MX', `En pause jusqu’au ${dayTime(p.pause.until)}`] : ['VALID', 'Prêt'];
            return (
              <li key={k} className="flex items-start gap-3 px-4 py-3">
                <span className="mt-0.5 w-6 shrink-0 font-bold tabular-nums">{i + 1}.</span>
                <div className="min-w-0 flex-1 text-[15px]">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">{p.label}<Pill status={state[0]} label={state[1]} /></p>
                  <p className="text-[14px] text-steel">{p.pause?.reason ?? p.note}</p>
                </div>
                <button type="button" aria-label={`Monter ${p.label}`} disabled={i === 0} onClick={() => move(i, -1)} className="grid h-11 w-11 place-items-center rounded-lg text-steel hover:bg-fog disabled:opacity-30"><ArrowUp size={17} /></button>
                <button type="button" aria-label={`Descendre ${p.label}`} disabled={i === f.providers.length - 1} onClick={() => move(i, 1)} className="grid h-11 w-11 place-items-center rounded-lg text-steel hover:bg-fog disabled:opacity-30"><ArrowDown size={17} /></button>
              </li>
            );
          })}
        </ol>
      </fieldset>
      <button type="submit" disabled={busy} className={buttonClass('dark')}>Enregistrer les réglages</button>
    </form>
  );
}

function SearchForm({ start, data, done }: { start: Draft; data: Status; done: () => Promise<void> }) {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [d, setD] = useState(start);
  const [preview, setPreview] = useState<Preview | null>(null);
  const body = { name: d.name, naf: d.naf, departments: d.departments, sizes: d.sizes, category: d.category || null, service: d.service || null, active: d.active };
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call(d.id ? `/admin/prospect-finder/searches/${d.id}` : '/admin/prospect-finder/searches', { method: d.id ? 'PUT' : 'POST', body }); await done(); }, 'Recherche enregistrée'); }}>
      <label className={label}>Nom de la recherche<input required minLength={2} maxLength={120} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} className={cn(field, 'mt-1.5')} /></label>
      <label className={label}>Codes d’activité (NAF), séparés par des virgules<input required maxLength={400} value={d.naf} onChange={(e) => { setD({ ...d, naf: e.target.value }); setPreview(null); }} placeholder="46.90Z, 47.11B" className={cn(field, 'mt-1.5 font-mono')} /><span className="mt-1 block text-[13.5px] font-normal text-steel">La liste officielle des codes est publiée par l’Insee (nomenclature NAF).</span></label>
      <label className={label}>Départements <span className="font-normal text-steel">(facultatif, séparés par des virgules)</span><input maxLength={400} value={d.departments} onChange={(e) => { setD({ ...d, departments: e.target.value }); setPreview(null); }} placeholder="69, 75, 2A" className={cn(field, 'mt-1.5 font-mono')} /></label>
      <fieldset>
        <legend className="text-[15px] font-medium">Taille <span className="font-normal text-steel">(facultatif ; rien de coché : toutes)</span></legend>
        <div className="mt-2 grid gap-x-4 sm:grid-cols-2">{Object.entries(data.sizes).map(([k, v]) => (
          <label key={k} className="flex min-h-10 items-center gap-2 text-[15px]"><input type="checkbox" checked={d.sizes.includes(k)} onChange={(e) => { setD({ ...d, sizes: e.target.checked ? [...d.sizes, k] : d.sizes.filter((x) => x !== k) }); setPreview(null); }} className="h-5 w-5 accent-night" />{v}</label>
        ))}</div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>Catégorie attribuée<select value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })} className={cn(field, 'mt-1.5')}><option value="">Aucune</option>{data.categories.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select></label>
        <label className={label}>Service proposé<select value={d.service} onChange={(e) => setD({ ...d, service: e.target.value })} className={cn(field, 'mt-1.5')}><option value="">Aucun</option>{data.services.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select></label>
      </div>
      <label className="flex min-h-11 items-center gap-2 text-[15px]"><input type="checkbox" checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} className="h-5 w-5 accent-night" />Recherche active</label>
      {d.id && <p className="text-[14px] text-steel">Changer les codes, départements ou tailles repart de la première page du registre. Les entreprises déjà ajoutées ne sont jamais reprises en double.</p>}
      {preview && (
        <div className="rounded-xl border border-line p-4 text-[15px]">
          <p className="font-semibold">{preview.total.toLocaleString('fr-FR')} entreprises actives dans le registre pour ces critères.</p>
          <p className="mt-1 text-steel">Sur la première page, écartées : {Object.entries(preview.excluded).filter(([, n]) => n).map(([k, n]) => `${n} ${data.exclusions[k]}`).join(', ') || 'aucune'}.</p>
          <ul className="mt-3 space-y-1">{preview.sample.map((s) => <li key={s.siren}><a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ember">{s.name} <ExternalLink size={13} /></a> <span className="text-steel">{[s.city, s.naf].filter(Boolean).join(', ')}</span></li>)}</ul>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={busy || !d.naf.trim()} onClick={() => void run(async () => setPreview(await call<Preview>('/admin/prospect-finder/preview', { body: { ...body, name: body.name || 'Aperçu' } })))} className={buttonClass('outline')}>Aperçu du registre</button>
        <button type="submit" disabled={busy} className={buttonClass('dark')}>Enregistrer</button>
      </div>
    </form>
  );
}

export default function FinderPage() {
  const { user, call } = useAuth();
  const admin = user?.role === 'ADMIN';
  const { busy, run } = useAction();
  const { data, error, loading, reload } = useApi<Status>('/admin/prospect-finder');
  const [edit, setEdit] = useState<Draft | null>(null);
  const running = !!data?.running;
  useEffect(() => { if (!running) return; const t = setInterval(() => void reload(), 5000); return () => clearInterval(t); }, [running, reload]);
  const name = (list: Item[], key: string | null) => (key ? list.find((x) => x.key === key)?.label ?? key : null);
  return (
    <>
      <PageTitle title="Recherche automatique" text="Entreprises trouvées dans le registre public français (Sirene, Licence Ouverte), sociétés seulement : jamais d’entrepreneur individuel, de société en diffusion partielle ni de société opposée à la prospection. Elles arrivent à « Prospect identifié » ; une personne vérifie avant tout email.">
        {admin && <button type="button" disabled={busy || running} onClick={() => void run(async () => { await call('/admin/prospect-finder/run', { body: {} }); await reload(); }, 'Passage lancé')} className={buttonClass('dark', small)}>{running ? 'Passage en cours…' : 'Lancer un passage maintenant'}</button>}
      </PageTitle>
      {!data ? <Panel><State error={error} loading={loading} retry={reload} /></Panel> : (
        <div className="space-y-6">
          <p className="max-w-3xl text-[15px] text-steel">{data.settings.enabled ? `Passage automatique chaque jour à partir de ${data.settings.hour} h (heure du Bénin).` : 'Passage automatique désactivé.'} {data.toComplete} entreprise{data.toComplete > 1 ? 's' : ''} sans adresse, à compléter : un nouvel essai a lieu 30 jours après chaque échec.</p>
          <Panel title="Recherches" aside={admin && <button type="button" onClick={() => setEdit(EMPTY)} className="inline-flex min-h-11 items-center gap-1.5 text-[14.5px] font-semibold text-ember"><Plus size={16} /> Nouvelle recherche</button>}>
            {data.searches.length ? <DataTable rows={data.searches} columns={[
              { label: 'Recherche', cell: (s) => !admin ? <span className="font-semibold">{s.name}</span> : <button type="button" onClick={() => setEdit({ id: s.id, name: s.name, naf: s.naf.replaceAll(',', ', '), departments: s.departments.replaceAll(',', ', '), sizes: s.sizes ? s.sizes.split(',') : [], category: s.category ?? '', service: s.service ?? '', active: s.active })} className="text-left font-semibold text-ember underline-offset-4 hover:underline">{s.name}</button> },
              { label: 'Critères', cell: (s) => <span className="font-mono text-[14px]">{[s.naf, s.departments && `dép. ${s.departments}`].filter(Boolean).join(' · ')}</span> },
              { label: 'Pour', cell: (s) => [name(data.categories, s.category), name(data.services, s.service)].filter(Boolean).join(' · ') || '—' },
              { label: 'Ajoutées', cell: (s) => `${s._count.companies}${s.totalFound !== null ? ` sur ${s.totalFound.toLocaleString('fr-FR')}` : ''}` },
              { label: 'État', cell: (s) => <Pill status={!s.active ? 'UNCHECKED' : s.exhausted ? 'NO_MX' : 'VALID'} label={!s.active ? 'Inactive' : s.exhausted ? 'Tout lu' : `Page ${s.nextPage}`} /> },
              ...(admin ? [{ label: '', cell: (s: Search) => <button type="button" aria-label={`Supprimer ${s.name}`} disabled={busy} onClick={() => void run(async () => { await call(`/admin/prospect-finder/searches/${s.id}`, { method: 'DELETE' }); await reload(); }, 'Recherche supprimée')} className="grid h-11 w-11 place-items-center rounded-lg text-steel hover:bg-fog hover:text-night"><Trash2 size={16} /></button> }] : []),
            ]} /> : <p className="px-5 py-6 text-[15px] text-steel">Aucune recherche.{admin ? ' Ajoutez-en une : codes d’activité, départements, taille.' : ' Un administrateur doit en créer une.'}</p>}
          </Panel>
          {admin && <Panel title="Réglages"><SettingsForm key={JSON.stringify([data.settings, data.providers])} s={data.settings} providers={data.providers} reload={reload} /></Panel>}
          <Panel title="Derniers passages">
            {data.runs.length ? (
              <ul className="divide-y divide-line">{data.runs.map((r) => (
                <li key={r.id} className="px-5 py-4 text-[15px]">
                  <p className="font-medium">{dayTime(r.startedAt)} · {r.trigger === 'AUTO' ? 'automatique' : 'lancé à la main'}{!r.finishedAt && ' · en cours'}</p>
                  <p className="text-steel">{r.created} ajoutée{r.created > 1 ? 's' : ''} · {r.excluded} écartée{r.excluded > 1 ? 's' : ''} · {r.duplicates} déjà connue{r.duplicates > 1 ? 's' : ''} · {r.emailsFound} adresse{r.emailsFound > 1 ? 's' : ''} trouvée{r.emailsFound > 1 ? 's' : ''} sur {r.enriched} cherchée{r.enriched > 1 ? 's' : ''}</p>
                  {r.log && <p className="mt-1.5 whitespace-pre-line break-words text-[14px]">{r.log}</p>}
                </li>
              ))}</ul>
            ) : <p className="px-5 py-6 text-[15px] text-steel">Aucun passage pour l’instant.</p>}
          </Panel>
        </div>
      )}
      <Dialog wide locked open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? edit.name : 'Nouvelle recherche'}>
        {edit && data && <SearchForm start={edit} data={data} done={async () => { setEdit(null); await reload(); }} />}
      </Dialog>
    </>
  );
}
