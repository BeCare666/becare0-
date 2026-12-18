'use client';

import { useParams } from 'next/navigation';
import { PageTitle, Panel, small, State } from '@/components/admin/ui';
import { ButtonLink } from '@/components/ui/button';
import { dayTime } from '@/lib/admin';
import { useApi } from '@/lib/use-api';

interface Detail {
  createdAt: string; lead: { id: string; name: string; company: string | null; sector: string | null };
  result: { score: number; title: string; text: string; axes: { key: string; label: string; score: number }[]; priorities: { id: string; title: string; text: string }[] };
  answers: { question: string; answer: string; points: number }[];
}

export default function DiagnosticPage() {
  const { id } = useParams<{ id: string }>();
  const { data: d, error, loading, reload } = useApi<Detail>(`/admin/diagnostics/${id}`);
  const back = { href: '/admin/diagnostics', label: 'Diagnostics' };
  if (!d) return <><PageTitle title="Diagnostic" back={back} /><Panel><State error={error} loading={loading} retry={reload} /></Panel></>;
  return (
    <>
      <PageTitle title={d.lead.name} text={[d.lead.company, d.lead.sector, dayTime(d.createdAt)].filter(Boolean).join(', ')} back={back}><ButtonLink href={`/admin/prospects/${d.lead.id}`} variant="dark" className={small}>Ouvrir la fiche du prospect</ButtonLink></PageTitle>
      <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="rounded-2xl bg-night p-6 text-mist">
            <p className="font-display text-[52px] font-bold leading-none tabular-nums">{d.result.score}<span className="text-[22px] text-haze"> / 100</span></p>
            <h2 className="mt-4 text-[21px] font-bold leading-snug">{d.result.title}</h2><p className="mt-2 text-[15.5px] leading-relaxed text-haze">{d.result.text}</p>
            <ul className="mt-6 space-y-4">{d.result.axes.map((a) => <li key={a.key}><div className="flex justify-between gap-4 text-[15px]"><span>{a.label}</span><b className="tabular-nums">{a.score}{' '}%</b></div><div className="mt-1.5 h-2 rounded-full bg-night-line"><div className="h-2 rounded-full bg-flame" style={{ width: `${a.score}%` }} /></div></li>)}</ul>
          </section>
          <Panel title="Priorités proposées">{d.result.priorities.length ? <ol className="divide-y divide-line">{d.result.priorities.map((p) => <li key={p.id} className="px-5 py-4"><p className="text-[15.5px] font-semibold">{p.title}</p><p className="mt-1 text-[15px] leading-relaxed text-steel">{p.text}</p></li>)}</ol> : <p className="px-5 py-6 text-[15px] text-steel">Toutes les réponses sont au maximum.</p>}</Panel>
        </div>
        <Panel title="Réponses"><ol className="divide-y divide-line">{d.answers.map((a) => <li key={a.question} className="flex items-start justify-between gap-5 px-5 py-4"><div><p className="text-[15px] text-steel">{a.question}</p><p className="mt-1 text-[15.5px] font-medium">{a.answer}</p></div><span className="shrink-0 text-[15px] font-semibold tabular-nums">{a.points}/3</span></li>)}</ol></Panel>
      </div>
    </>
  );
}
