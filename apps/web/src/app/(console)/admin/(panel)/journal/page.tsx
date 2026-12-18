'use client';

import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { field, PageTitle, Pager, Panel, State } from '@/components/admin/ui';
import { dayTime, type Paged } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/use-api';

type Json = Record<string, unknown> | null;
interface Entry { id: string; actorId: string; actorName: string; action: 'CREATE' | 'UPDATE' | 'DELETE'; entity: string; entityId: string | null; before: Json; after: Json; ip: string | null; createdAt: string }
interface Audit extends Paged<Entry> { entities: string[]; actors: { actorId: string; actorName: string }[] }
const ACTIONS = { CREATE: 'Ajout ou action', UPDATE: 'Modification', DELETE: 'Suppression' } as const;
const EMPTY = { entity: '', actor: '', action: '', from: '', to: '' };

const show = (v: unknown) => (v === null || v === undefined || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v, null, 1) : String(v));

/** Avant / après, champ par champ. Une modification n'affiche que les champs envoyés ; les champs changés sont marqués. */
function Diff({ e }: { e: Entry }) {
  const before = e.before ?? {}; const after = e.after ?? {};
  const keys = e.action === 'UPDATE' && e.before ? Object.keys(after) : [...new Set([...Object.keys(before), ...Object.keys(after)])];
  if (!keys.length) return <p className="text-[14.5px] text-steel">{e.action === 'DELETE' ? 'Les données supprimées ne sont pas conservées.' : 'Aucun détail enregistré.'}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] text-left text-[14.5px]">
        <thead className="text-[13.5px] text-steel"><tr><th className="py-2 pr-4 font-medium">Champ</th>{e.before && <th className="py-2 pr-4 font-medium">Avant</th>}<th className="py-2 font-medium">{e.before ? 'Après' : 'Valeur'}</th></tr></thead>
        <tbody className="divide-y divide-line">
          {keys.map((k) => {
            const was = show(before[k]); const now = show(after[k]);
            const changed = !!e.before && was !== now;
            return (
              <tr key={k} className={changed ? 'bg-flame/15' : ''}>
                <th scope="row" className="py-2 pr-4 align-top font-medium">{k}{changed && <span className="sr-only"> (modifié)</span>}</th>
                {e.before && <td className="max-w-[24rem] whitespace-pre-wrap break-words py-2 pr-4 align-top text-steel">{was}</td>}
                <td className="max-w-[24rem] whitespace-pre-wrap break-words py-2 align-top">{now}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function AuditPage() {
  const { user } = useAuth();
  const [f, setF] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const q = new URLSearchParams({ ...f, page: String(page) }).toString();
  const { data, error, loading, reload } = useApi<Audit>(`/admin/audit?${q}`);
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { setF({ ...f, [k]: e.target.value }); setPage(1); };
  if (user && user.role !== 'ADMIN') return <><PageTitle title="Journal" /><Panel><p className="px-5 py-6 text-[15px] text-steel">Cette page est réservée aux administrateurs.</p></Panel></>;
  return (
    <>
      <PageTitle title="Journal" text="Qui a modifié quoi dans l’admin, et quand. Les mots de passe et les liens secrets n’y figurent jamais." />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <label className="text-[14.5px] font-medium">Élément<select value={f.entity} onChange={set('entity')} className={`${field} mt-1`}><option value="">Tous</option>{data?.entities.map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="text-[14.5px] font-medium">Auteur<select value={f.actor} onChange={set('actor')} className={`${field} mt-1`}><option value="">Tous</option>{data?.actors.map((a) => <option key={a.actorId} value={a.actorId}>{a.actorName}</option>)}</select></label>
        <label className="text-[14.5px] font-medium">Action<select value={f.action} onChange={set('action')} className={`${field} mt-1`}><option value="">Toutes</option>{Object.entries(ACTIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="text-[14.5px] font-medium">Du<input type="date" value={f.from} onChange={set('from')} className={`${field} mt-1`} /></label>
        <label className="text-[14.5px] font-medium">Au<input type="date" value={f.to} onChange={set('to')} className={`${field} mt-1`} /></label>
      </div>
      <Panel>
        {data?.items.length && !error ? (
          <>
            <ul className="divide-y divide-line">
              {data.items.map((e) => (
                <li key={e.id}>
                  <button type="button" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)} className="flex w-full items-center gap-4 px-5 py-3.5 text-left hover:bg-mist">
                    <span className="min-w-0 flex-1"><span className="block text-[15.5px]"><b className="font-semibold">{e.actorName}</b> · {ACTIONS[e.action] ?? e.action} · {e.entity}</span><span className="block break-all text-[14px] text-steel">{dayTime(e.createdAt)}{e.entityId && ` · ${e.entityId}`}</span></span>
                    <ChevronDown size={18} className={open === e.id ? 'rotate-180' : ''} />
                  </button>
                  {open === e.id && <div className="px-5 pb-5"><Diff e={e} />{e.ip && <p className="mt-3 text-[13.5px] text-steel">Adresse IP : {e.ip}</p>}</div>}
                </li>
              ))}
            </ul>
            <Pager page={page} total={data.total} go={setPage} />
          </>
        ) : <State error={error} loading={loading} empty="Aucune écriture pour ces filtres." retry={reload} />}
      </Panel>
    </>
  );
}
