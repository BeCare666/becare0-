'use client';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { QuoteForm, type QuoteBody } from '@/components/admin/quote-form';
import { PageTitle, Panel, State, useAction } from '@/components/admin/ui';
import { beninDay, beninIso, money } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { useApi } from '@/lib/use-api';

interface Lead { id: string; name: string; company: string | null; deepDiagnostics: { status: string; deductible: number; createdAt: string; quote: { id: string } | null }[] }

/** Même règle que le serveur : le plus ancien diagnostic approfondi payé, pas encore déduit. */
const deductionOf = (l: Lead) => [...l.deepDiagnostics].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).find((d) => (d.status === 'PAID' || d.status === 'DONE') && !d.quote && d.deductible > 0)?.deductible ?? 0;

interface Application { programTitle: string; program: { price: number | null; months: number | null } | null }

/** Devis issu d'une candidature : les mensualités du programme sont déjà posées, il reste le prix normal à saisir. */
function fromProgram({ programTitle, program }: Application): QuoteBody {
  const n = program?.months ?? 1;
  const due = (i: number) => { const [y, m, d] = beninDay().split('-').map(Number); const last = new Date(Date.UTC(y, m + i, 0)).getUTCDate(); return beninIso(new Date(Date.UTC(y, m - 1 + i, Math.min(d, last))).toISOString().slice(0, 10), '23:59'); };
  return { title: programTitle, lines: [{ label: 'Projet au prix normal', amount: 0 }], installments: Array.from({ length: n }, (_, i) => ({ label: n > 1 ? `Mois ${i + 1} sur ${n}` : 'Paiement', amount: program?.price ?? 0, dueAt: i ? due(i) : null })) };
}

export default function NewQuotePage() {
  const { lead } = useParams<{ lead: string }>();
  const { call } = useAuth();
  const router = useRouter();
  const { busy, run } = useAction();
  const { data: l, error, loading, reload } = useApi<Lead>(`/admin/leads/${lead}`);
  const wanted = useSearchParams().get('candidature');
  const application = useApi<Application>(wanted ? `/admin/program-applications/${encodeURIComponent(wanted)}` : null);
  const back = { href: `/admin/prospects/${lead}`, label: l?.name ?? 'Prospect' };
  if (!l || (wanted && application.loading)) return <><PageTitle title="Nouveau devis" back={back} /><Panel><State error={error} loading={loading} retry={reload} /></Panel></>;
  const deduction = deductionOf(l);
  return (
    <>
      <PageTitle title="Nouveau devis" text={`Pour ${l.name}${l.company ? `, ${l.company}` : ''}. Il reste en brouillon jusqu’à son envoi.${deduction ? ` Son diagnostic approfondi est déduit : ${money(deduction)}.` : ''}`} back={back} />
      <div className="max-w-4xl">
        <QuoteForm initial={application.data ? fromProgram(application.data) : undefined} deduction={deduction} busy={busy} submitLabel="Enregistrer le brouillon" onSubmit={(body) => void run(async () => {
          const r = await call<{ id: string }>('/admin/quotes', { body: { ...body, leadId: lead } });
          router.replace(`/admin/devis/${r.id}`);
        }, 'Brouillon enregistré')} />
      </div>
    </>
  );
}
