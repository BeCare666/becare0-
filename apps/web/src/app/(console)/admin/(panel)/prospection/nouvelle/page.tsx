'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CompanyForm, EMPTY_COMPANY, type ProspectLists } from '@/components/admin/company-form';
import { PageTitle, Panel, State, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import type { LegalBasis } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/use-api';

export default function NewCompanyPage() {
  const { call } = useAuth();
  const router = useRouter();
  const { busy, run } = useAction();
  const rules = useApi<{ bases: LegalBasis[] } & ProspectLists>('/admin/prospecting/rules');
  const [f, setF] = useState(EMPTY_COMPANY);
  const [twin, setTwin] = useState<{ message: string; id: string } | null>(null);
  const back = { href: '/admin/prospection', label: 'Entreprises' };
  if (!rules.data) return <><PageTitle title="Ajouter une entreprise" back={back} /><Panel><State error={rules.error} loading={rules.loading} retry={rules.reload} /></Panel></>;

  const save = (force: boolean) => run(async () => {
    try {
      const r = await call<{ id: string }>('/admin/companies', { body: { ...f, force } });
      router.push(`/admin/prospection/${r.id}`);
    } catch (e) {
      const d = (e as { data?: { message?: string; id?: string } }).data;
      if (d?.id) { setTwin({ message: d.message ?? 'Doublon', id: d.id }); return; }
      throw e;
    }
  }, 'Entreprise ajoutée');

  return (
    <>
      <PageTitle title="Ajouter une entreprise" back={back} />
      <Panel>
        <form className="space-y-6 p-5" onSubmit={(e) => { e.preventDefault(); setTwin(null); void save(false); }}>
          <CompanyForm value={f} set={setF} bases={rules.data.bases} lists={rules.data} />
          {twin && (
            <div role="alert" className="rounded-xl border border-ember p-4 text-[15px]">
              <p className="font-semibold">Doublon possible : {twin.message}.</p>
              <p className="mt-2 flex flex-wrap gap-4"><Link href={`/admin/prospection/${twin.id}`} className="font-semibold text-ember underline underline-offset-4">Ouvrir la fiche existante</Link>{!twin.message.includes('déjà enregistré') && <button type="button" disabled={busy} onClick={() => void save(true)} className="font-semibold underline underline-offset-4">C’est une autre entreprise, l’ajouter quand même</button>}</p>
            </div>
          )}
          <button type="submit" disabled={busy} className={buttonClass('dark')}>Ajouter</button>
        </form>
      </Panel>
    </>
  );
}
