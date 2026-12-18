'use client';

import { useParams, useRouter } from 'next/navigation';
import { QuoteForm } from '@/components/admin/quote-form';
import { PageTitle, Panel, State, useAction } from '@/components/admin/ui';
import { money } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/use-api';

interface Lead { id: string; name: string; company: string | null; deepDiagnostics: { status: string; deductible: number; createdAt: string; quote: { id: string } | null }[] }

/** Même règle que le serveur : le plus ancien diagnostic approfondi payé, pas encore déduit. */
const deductionOf = (l: Lead) => [...l.deepDiagnostics].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).find((d) => (d.status === 'PAID' || d.status === 'DONE') && !d.quote && d.deductible > 0)?.deductible ?? 0;

export default function NewQuotePage() {
  const { lead } = useParams<{ lead: string }>();
  const { call } = useAuth();
  const router = useRouter();
  const { busy, run } = useAction();
  const { data: l, error, loading, reload } = useApi<Lead>(`/admin/leads/${lead}`);
  const back = { href: `/admin/prospects/${lead}`, label: l?.name ?? 'Prospect' };
  if (!l) return <><PageTitle title="Nouveau devis" back={back} /><Panel><State error={error} loading={loading} retry={reload} /></Panel></>;
  const deduction = deductionOf(l);
  return (
    <>
      <PageTitle title="Nouveau devis" text={`Pour ${l.name}${l.company ? `, ${l.company}` : ''}. Il reste en brouillon jusqu’à son envoi.${deduction ? ` Son diagnostic approfondi est déduit : ${money(deduction)}.` : ''}`} back={back} />
      <div className="max-w-4xl">
        <QuoteForm deduction={deduction} busy={busy} submitLabel="Enregistrer le brouillon" onSubmit={(body) => void run(async () => {
          const r = await call<{ id: string }>('/admin/quotes', { body: { ...body, leadId: lead } });
          router.replace(`/admin/devis/${r.id}`);
        }, 'Brouillon enregistré')} />
      </div>
    </>
  );
}
