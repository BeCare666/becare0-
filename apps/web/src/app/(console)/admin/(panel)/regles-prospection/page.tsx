'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { field, PageTitle, Panel, small, State, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { COUNTRIES, EMAIL_KINDS, type Country, type LegalBasis } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

interface Rules { bases: LegalBasis[]; isDefault: boolean }

function Editor({ start, admin, reload }: { start: LegalBasis[]; admin: boolean; reload: () => Promise<void> }) {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [bases, setBases] = useState(start);
  const set = (i: number, b: Partial<LegalBasis>) => setBases(bases.map((x, j) => (j === i ? { ...x, ...b } : x)));
  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); void run(async () => { await call('/admin/prospecting/rules', { method: 'PUT', body: { bases } }); await reload(); }, 'Règles enregistrées'); }}>
      {(Object.keys(COUNTRIES) as Country[]).map((country) => (
        <Panel key={country} title={COUNTRIES[country]} aside={admin ? <button type="button" onClick={() => setBases([...bases, { key: '', country, label: '', kinds: ['GENERIC'], needsSourceUrl: false, needsNote: false }])} className="inline-flex min-h-11 items-center gap-1.5 text-[14.5px] font-semibold text-ember"><Plus size={16} /> Ajouter</button> : undefined}>
          <ul className="divide-y divide-line">
            {bases.map((b, i) => b.country !== country ? null : (
              <li key={i} className="space-y-3 px-5 py-4">
                <div className="grid gap-3 sm:grid-cols-[12rem_minmax(0,1fr)_auto]">
                  <label className="text-[14.5px] font-medium">Clé<input required disabled={!admin} pattern="[a-z0-9\-]{2,40}" title="Lettres minuscules, chiffres et tirets" value={b.key} onChange={(e) => set(i, { key: e.target.value })} className={cn(field, 'mt-1 font-mono')} /></label>
                  <label className="text-[14.5px] font-medium">Libellé<input required disabled={!admin} maxLength={300} value={b.label} onChange={(e) => set(i, { label: e.target.value })} className={cn(field, 'mt-1')} /></label>
                  {admin && <button type="button" aria-label={`Retirer ${b.label || 'cette base'}`} onClick={() => setBases(bases.filter((_, j) => j !== i))} className="mt-6 grid h-11 w-11 place-items-center rounded-lg text-steel hover:bg-fog hover:text-night"><Trash2 size={17} /></button>}
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
                  {(Object.keys(EMAIL_KINDS) as ('GENERIC' | 'NAMED')[]).map((k) => (
                    <label key={k} className="flex min-h-11 items-center gap-2"><input type="checkbox" disabled={!admin} checked={b.kinds.includes(k)} onChange={(e) => set(i, { kinds: e.target.checked ? [...b.kinds, k] : b.kinds.filter((x) => x !== k) })} className="h-5 w-5 accent-night" />Adresse {k === 'GENERIC' ? 'générique' : 'nominative'}</label>
                  ))}
                  <label className="flex min-h-11 items-center gap-2"><input type="checkbox" disabled={!admin} checked={b.needsSourceUrl} onChange={(e) => set(i, { needsSourceUrl: e.target.checked })} className="h-5 w-5 accent-night" />Page source obligatoire</label>
                  <label className="flex min-h-11 items-center gap-2"><input type="checkbox" disabled={!admin} checked={b.needsNote} onChange={(e) => set(i, { needsNote: e.target.checked })} className="h-5 w-5 accent-night" />Précision obligatoire</label>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      ))}
      {admin && <button type="submit" disabled={busy || bases.some((b) => !b.kinds.length)} className={buttonClass('dark')}>Enregistrer les règles</button>}
    </form>
  );
}

export default function RulesPage() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi<Rules>('/admin/prospecting/rules');
  return (
    <>
      <PageTitle title="Règles par pays" text="Bases légales possibles pour solliciter une entreprise. Sans base valable pour son pays, aucun email ne peut être préparé." />
      <p className="mb-6 max-w-3xl rounded-xl border border-ember bg-white p-4 text-[15px]">Liste de départ validée le 18 décembre 2026, à faire relire par un juriste avant les premiers envois, en particulier pour la Belgique. Une base utilisée par une entreprise ne peut pas être retirée.</p>
      {data ? <Editor key={JSON.stringify(data.bases)} start={data.bases} admin={user?.role === 'ADMIN'} reload={reload} /> : <Panel><State error={error} loading={loading} retry={reload} /></Panel>}
    </>
  );
}
