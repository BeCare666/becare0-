'use client';

import { useState } from 'react';
import { PageTitle, Panel, State, Tabs } from '@/components/admin/ui';
import { money } from '@/lib/admin';
import { useApi } from '@/lib/use-api';

type Key = 'identified' | 'qualified' | 'prepared' | 'sent' | 'replied' | 'interested' | 'meetings' | 'signed' | 'revenue';
interface Stats {
  days: Days; byMonth: boolean;
  funnel: Record<Key, number>;
  emails: { prepared: number; sent: number; followUps: number };
  sentSeries: [string, number][];
}
type Days = '7' | '30' | '90' | '365' | 'all';
const PERIODS: [Days, string][] = [['7', '7 jours'], ['30', '30 jours'], ['90', '90 jours'], ['365', '12 mois'], ['all', 'Depuis le début']];

/** Les 9 indicateurs de la présentation, dans l'ordre. « Taux » : part de l'étape précédente qui atteint celle-ci. */
const FIGURES: [Key, string, string, Key?][] = [
  ['identified', 'Entreprises identifiées', 'Ajoutées pendant la période'],
  ['qualified', 'Contacts qualifiés', 'Arrivées à « Contact vérifié » ou plus loin', 'identified'],
  ['prepared', 'Emails préparés', 'Entreprises arrivées à « Email préparé » ou plus loin', 'qualified'],
  ['sent', 'Emails envoyés', 'Entreprises arrivées à « Email envoyé » ou plus loin', 'prepared'],
  ['replied', 'Réponses reçues', 'Arrivées à « Réponse reçue » ou plus loin', 'sent'],
  ['interested', 'Prospects intéressés', 'Arrivés à « Rendez-vous obtenu » ou plus loin', 'replied'],
  ['meetings', 'Rendez-vous obtenus', 'Rendez-vous de l’agenda des fiches issues de la prospection, hors annulés'],
  ['signed', 'Contrats signés', 'Arrivés à « Client signé »', 'interested'],
  ['revenue', 'Chiffre d’affaires généré', 'Paiements reçus des fiches issues de la prospection'],
];

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const when = (k: string, month: boolean) => { const [y, m, d] = k.split('-'); return month ? `${MONTHS[Number(m) - 1]} ${y}` : `${Number(d)} ${MONTHS[Number(m) - 1]}`; };

/** Emails envoyés par jour (ou par mois) : barres fines, une seule couleur, valeur au survol et tableau pour les lecteurs d'écran. */
function SentChart({ series, month }: { series: [string, number][]; month: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...series.map(([, n]) => n));
  const total = series.reduce((a, [, n]) => a + n, 0);
  if (!total) return <p className="px-5 py-6 text-[15px] text-steel">Aucun email envoyé sur la période.</p>;
  const tip = hover === null ? null : series[hover];
  return (
    <div className="p-5">
      <p className="mb-3 h-6 text-[15px]" aria-hidden>{tip ? <><b className="tabular-nums">{tip[1]}</b> <span className="text-steel">le {when(tip[0], month)}</span></> : <span className="text-steel">Maximum : {max} {month ? 'par mois' : 'par jour'}</span>}</p>
      <div className="flex h-40 items-end gap-[2px] border-b border-line" onMouseLeave={() => setHover(null)} aria-hidden>
        {series.map(([k, n], i) => (
          <div key={k} onMouseEnter={() => setHover(i)} className="flex h-full min-w-0 flex-1 items-end">
            <div className={`w-full rounded-t-[4px] ${hover === i ? 'bg-ember' : 'bg-night'}`} style={{ height: n ? `${Math.max(2, (n / max) * 100)}%` : 0 }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[13.5px] text-steel" aria-hidden><span>{when(series[0][0], month)}</span><span>{when(series.at(-1)![0], month)}</span></div>
      <table className="sr-only"><caption>Emails envoyés {month ? 'par mois' : 'par jour'}</caption><tbody>{series.filter(([, n]) => n).map(([k, n]) => <tr key={k}><th scope="row">{when(k, month)}</th><td>{n}</td></tr>)}</tbody></table>
    </div>
  );
}

export default function ProspectingDashboard() {
  const [days, setDays] = useState<Days>('30');
  const { data: s, error, loading, reload } = useApi<Stats>(`/admin/prospecting/stats?days=${days}`);
  return (
    <>
      <PageTitle title="Tableau de bord de la prospection" text="Une entreprise compte dans chaque étape qu’elle a atteinte, au moment où elle l’a atteinte pour la première fois, même si elle est allée plus loin depuis." />
      <div className="mb-5"><Tabs label="Période" value={days} set={setDays} options={PERIODS} /></div>
      {!s ? <Panel><State error={error} loading={loading} retry={reload} /></Panel> : (
        <>
          <dl className="grid grid-cols-1 overflow-hidden rounded-2xl border border-line bg-white sm:grid-cols-2 xl:grid-cols-3">
            {FIGURES.map(([k, label, note, from]) => {
              const n = s.funnel[k];
              const base = from ? s.funnel[from] : 0;
              return (
                <div key={k} className="flex flex-col-reverse justify-end gap-1 border-b border-r border-line px-5 py-5">
                  <dt className="text-[15px] text-steel">
                    <span className="font-medium text-night">{label}</span>
                    <span className="block text-[14px]">{note}</span>
                    {from && base > 0 && <span className="mt-1 block text-[14px]"><b className="text-night tabular-nums">{Math.round((n / base) * 100)}&nbsp;%</b> de l’étape précédente</span>}
                    {k === 'sent' && s.emails.sent > 0 && <span className="mt-1 block text-[14px]">{s.emails.sent} email{s.emails.sent > 1 ? 's' : ''} confirmé{s.emails.sent > 1 ? 's' : ''} depuis Gmail, dont {s.emails.followUps} relance{s.emails.followUps > 1 ? 's' : ''}</span>}
                  </dt>
                  <dd className="font-display text-[30px] font-bold leading-none tabular-nums">{k === 'revenue' ? money(n) : n}</dd>
                </div>
              );
            })}
          </dl>
          <p className="mt-4 max-w-3xl text-[15px] text-steel">Les taux comparent deux étapes de la même période : une entreprise identifiée en fin de période peut n’être contactée qu’au début de la suivante.</p>
          <Panel title={`Emails envoyés ${s.byMonth ? 'par mois' : 'par jour'}`} className="mt-6"><SentChart series={s.sentSeries} month={s.byMonth} /></Panel>
        </>
      )}
    </>
  );
}
