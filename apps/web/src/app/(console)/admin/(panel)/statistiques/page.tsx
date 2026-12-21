'use client';

import { useState } from 'react';
import { Bars, PageTitle, Panel, State, Tabs } from '@/components/admin/ui';
import { METHODS, money, SOURCES, STATUSES } from '@/lib/admin';
import { useApi } from '@/lib/use-api';

interface Period { leads: number; diagnostics: number; avgScore: number | null; appointments: number; quotesSent: number; quotesAccepted: number; received: number; deepPaid: number }
interface Stats { days: number; current: Period; previous: Period; bySource: Record<string, number>; byCampaign: Record<string, number>; byStatus: Record<string, number>; byMethod: Record<string, number>; byConversion?: Record<string, number> }
type Days = '30' | '90' | '365';
const PERIODS: [Days, string][] = [['30', '30 jours'], ['90', '90 jours'], ['365', '12 mois']];
const BEFORE: Record<Days, string> = { '30': 'les 30 jours d’avant', '90': 'les 90 jours d’avant', '365': 'les 12 mois d’avant' };

const CONVERSIONS: [string, string][] = [['whatsapp', 'Clics sur WhatsApp'], ['diagnostic_start', 'Diagnostics commencés'], ['diagnostic_done', 'Diagnostics terminés'], ['booking', 'Demandes de rendez-vous'], ['audit', 'Demandes d’audit ou de diagnostic facture']];

const FIGURES: [keyof Period, string, ((n: number) => string)?][] = [
  ['leads', 'Nouveaux prospects'],
  ['diagnostics', 'Diagnostics remplis'],
  ['appointments', 'Rendez-vous demandés'],
  ['quotesSent', 'Devis envoyés'],
  ['quotesAccepted', 'Devis acceptés'],
  ['deepPaid', 'Diagnostics approfondis payés'],
  ['received', 'Montant reçu', money],
];

/** Écart avec la période précédente, sans pourcentage quand elle était à zéro. */
function change(now: number, before: number) {
  if (now === before) return 'stable';
  if (!before) return 'en hausse';
  const p = Math.round(((now - before) / before) * 100);
  return `${p > 0 ? '+' : ''}${p}\u00a0%`;
}

export default function StatsPage() {
  const [days, setDays] = useState<Days>('30');
  const { data: s, error, loading, reload } = useApi<Stats>(`/admin/stats?days=${days}`);
  const empty = `Aucun prospect sur ${PERIODS.find(([d]) => d === days)![1]}.`;
  return (
    <>
      <PageTitle title="Statistiques" text="Chaque chiffre est comparé à la période précédente de même durée." />
      <div className="mb-5"><Tabs label="Période" value={days} set={setDays} options={PERIODS} /></div>
      {!s ? <Panel><State error={error} loading={loading} retry={reload} /></Panel> : (
        <>
          <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-white md:grid-cols-3 xl:grid-cols-4">
            {FIGURES.map(([k, label, fmt = String]) => {
              const now = s.current[k] ?? 0; const before = s.previous[k] ?? 0;
              return (
                <div key={k} className="flex flex-col-reverse justify-end gap-1 border-b border-r border-line px-5 py-5">
                  <dt className="text-[15px] text-steel">{label}<span className="block text-[14px]">{fmt(before)} sur {BEFORE[days]}, {change(now, before)}</span></dt>
                  <dd className="font-display text-[30px] font-bold leading-none tabular-nums">{fmt(now)}</dd>
                </div>
              );
            })}
            <div className="flex flex-col-reverse justify-end gap-1 border-b border-r border-line px-5 py-5">
              <dt className="text-[15px] text-steel">Score moyen au diagnostic<span className="block text-[14px]">{s.previous.avgScore ?? '—'} sur {BEFORE[days]}</span></dt>
              <dd className="font-display text-[30px] font-bold leading-none tabular-nums">{s.current.avgScore ?? '—'}</dd>
            </div>
          </dl>
          {s.current.quotesSent > 0 && <p className="mt-4 text-[15px] text-steel">Devis acceptés pour 100 envoyés sur la période : <b className="text-night">{Math.round((s.current.quotesAccepted / s.current.quotesSent) * 100)}</b>. Un devis envoyé en fin de période peut être accepté au début de la suivante.</p>}

          <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
            <Panel title="Actions sur le site"><Bars empty="Aucune action comptée sur la période." data={CONVERSIONS.filter(([k]) => s.byConversion?.[k]).map(([k, label]) => [label, s.byConversion![k]])} /></Panel>
            <Panel title="Prospects par formulaire"><Bars empty={empty} data={Object.entries(s.bySource).map(([k, n]) => [SOURCES[k] ?? k, n])} /></Panel>
            <Panel title="Prospects par publicité"><Bars empty={empty} data={Object.entries(s.byCampaign)} /></Panel>
            <Panel title="Où en sont les prospects de la période"><Bars empty={empty} data={Object.entries(s.byStatus).map(([k, n]) => [STATUSES[k as keyof typeof STATUSES] ?? k, n])} /></Panel>
            <Panel title="Montant reçu par moyen de paiement"><Bars empty="Aucun paiement reçu sur la période." format={money} data={Object.entries(s.byMethod).map(([k, n]) => [METHODS[k as keyof typeof METHODS] ?? k, n])} /></Panel>
          </div>
        </>
      )}
    </>
  );
}
