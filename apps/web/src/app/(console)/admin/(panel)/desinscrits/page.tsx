'use client';

import { useState } from 'react';
import { DataTable, field, PageTitle, Pager, Panel, small, State, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { dayTime, type Paged } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

interface Row { id: string; email: string; origin: 'LINK' | 'REPLY' | 'MANUAL'; note: string | null; createdBy: string | null; createdAt: string }
const ORIGINS = { LINK: 'Lien de désinscription', REPLY: 'Réponse à un email', MANUAL: 'Ajout par l’équipe' };

export default function UnsubscribesPage() {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({ email: '', note: '' });
  const { data, error, loading, reload } = useApi<Paged<Row>>(`/admin/unsubscribes?${new URLSearchParams({ q, page: String(page) })}`);
  return (
    <>
      <PageTitle title="Désinscrits" text="Ces adresses ne doivent plus recevoir de sollicitation. La liste n’est jamais vidée : aucun email ne peut être préparé pour elles." />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <label className="mb-5 block text-[14.5px] font-medium">Rechercher<input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className={cn(field, 'mt-1 max-w-sm')} /></label>
          <Panel>
            {data?.items.length && !error ? (
              <>
                <DataTable rows={data.items} columns={[
                  { label: 'Adresse', cell: (r) => <span className="break-all font-medium">{r.email}</span> },
                  { label: 'Origine', cell: (r) => <span>{ORIGINS[r.origin]}{r.note && <span className="block text-[14px] text-steel">{r.note}</span>}</span> },
                  { label: 'Date', cell: (r) => <span>{dayTime(r.createdAt)}{r.createdBy && <span className="block text-[14px] text-steel">{r.createdBy}</span>}</span> },
                ]} />
                <Pager page={page} total={data.total} go={setPage} />
              </>
            ) : <State error={error} loading={loading} empty={q ? 'Aucune adresse ne correspond.' : 'Aucune désinscription pour l’instant.'} retry={reload} />}
          </Panel>
        </div>
        <Panel title="Ajouter une adresse">
          <form className="space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); void run(async () => { const r = await call<{ already: boolean }>('/admin/unsubscribes', { body: { email: form.email, note: form.note || undefined } }); setForm({ email: '', note: '' }); await reload(); if (r.already) throw new Error('Cette adresse était déjà désinscrite'); }, 'Adresse désinscrite'); }}>
            <p className="text-[14.5px] text-steel">Pour une demande reçue par email, par téléphone ou de vive voix. Les entreprises qui utilisent cette adresse passent à « Prospect non intéressé ».</p>
            <input type="email" required maxLength={190} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} aria-label="Adresse email" placeholder="adresse@entreprise.fr" className={field} />
            <input maxLength={300} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} aria-label="Précision" placeholder="Précision (facultatif)" className={field} />
            <button type="submit" disabled={busy} className={buttonClass('dark', cn(small, 'w-full'))}>Désinscrire</button>
          </form>
        </Panel>
      </div>
    </>
  );
}
