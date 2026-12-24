'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { beninDay, beninIso, money } from '@/lib/admin';
import { cn } from '@/lib/cn';
import { field, Panel, small } from './ui';

export interface QuoteBody {
  title: string; notes?: string; validUntil?: string | null;
  /** Part prise en charge par BeCare. */
  support?: number;
  lines: { label: string; amount: number }[];
  installments: { label: string; amount: number; dueAt?: string | null }[];
}
interface Line { label: string; amount: string }
interface Step { label: string; amount: string; due: string }
const label = 'block text-[15px] font-medium';
const input = cn(field, 'mt-1.5 font-normal');
const num = (s: string) => (/^\d+$/.test(s.replace(/\s/g, '')) ? Number(s.replace(/\s/g, '')) : 0);
const remove = 'grid h-11 w-11 shrink-0 place-items-center rounded-lg text-steel hover:bg-fog hover:text-night disabled:opacity-30';

/** Lignes, puis acompte et échéances. La somme des échéances doit faire le total : le reste à répartir s'affiche en direct. */
export function QuoteForm({ initial, deduction, busy, submitLabel, onSubmit }: { initial?: QuoteBody; deduction: number; busy: boolean; submitLabel: string; onSubmit: (b: QuoteBody) => void }) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [valid, setValid] = useState(initial?.validUntil ? beninDay(initial.validUntil) : '');
  const [support, setSupport] = useState(initial?.support ? String(initial.support) : '');
  const [lines, setLines] = useState<Line[]>(initial?.lines.map((l) => ({ label: l.label, amount: l.amount ? String(l.amount) : '' })) ?? [{ label: '', amount: '' }]);
  const [steps, setSteps] = useState<Step[]>(initial?.installments.map((i) => ({ label: i.label, amount: String(i.amount), due: i.dueAt ? beninDay(i.dueAt) : '' })) ?? [{ label: 'Acompte', amount: '', due: '' }]);
  const total = lines.reduce((s, l) => s + num(l.amount), 0) - deduction - num(support);
  const planned = steps.reduce((s, i) => s + num(i.amount), 0);
  const left = total - planned;

  const setLine = (i: number, v: Partial<Line>) => setLines(lines.map((l, n) => (n === i ? { ...l, ...v } : l)));
  const setStep = (i: number, v: Partial<Step>) => setSteps(steps.map((s, n) => (n === i ? { ...s, ...v } : s)));
  const submit = () => onSubmit({
    title, notes, support: num(support), validUntil: valid ? beninIso(valid, '23:59') : null,
    lines: lines.map((l) => ({ label: l.label, amount: num(l.amount) })),
    installments: steps.map((s) => ({ label: s.label, amount: num(s.amount), dueAt: s.due ? beninIso(s.due, '23:59') : null })),
  });

  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <Panel title="Devis">
        <div className="space-y-4 p-5">
          <label className={label}>Objet du devis<input required minLength={2} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Par exemple : automatisation des relances clients" className={input} /></label>
          <label className={cn(label, 'max-w-xs')}>Valable jusqu’au (facultatif)<input type="date" min={beninDay()} value={valid} onChange={(e) => setValid(e.target.value)} className={input} /></label>
        </div>
      </Panel>

      <Panel title="Lignes">
        <ul className="divide-y divide-line">
          {lines.map((l, i) => (
            <li key={i} className="grid grid-cols-[minmax(0,1fr)_2.75rem] gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_11rem_2.75rem] sm:items-end">
              <label className={label}>Désignation<input required maxLength={250} value={l.label} onChange={(e) => setLine(i, { label: e.target.value })} className={input} /></label>
              <label className={cn(label, 'col-start-1 sm:col-start-auto')}>Montant (FCFA)<input required inputMode="numeric" pattern="[0-9 ]+" value={l.amount} onChange={(e) => setLine(i, { amount: e.target.value })} className={cn(input, 'tabular-nums')} /></label>
              <button type="button" aria-label={`Retirer la ligne ${i + 1}`} disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, n) => n !== i))} className={cn(remove, 'col-start-2 row-start-1 self-end sm:col-start-auto sm:row-start-auto')}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
        <div className="border-t border-line px-5 py-4">
          <button type="button" onClick={() => setLines([...lines, { label: '', amount: '' }])} className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-ember"><Plus size={17} /> Ajouter une ligne</button>
          <div className="mt-2 flex flex-wrap items-end gap-x-4 gap-y-2">
            <label className={label}>Part prise en charge par BeCare (facultatif)<input inputMode="numeric" pattern="[0-9 ]*" value={support} onChange={(e) => setSupport(e.target.value)} placeholder="0" className={cn(input, 'tabular-nums')} /></label>
            {left > 0 && planned > 0 && <button type="button" onClick={() => setSupport(String(num(support) + left))} className="min-h-11 text-[15px] font-semibold text-ember">BeCare prend le reste : {money(left)}</button>}
          </div>
          <dl className="mt-3 space-y-1.5 text-[15.5px]">
            {deduction > 0 && <div className="flex justify-between gap-4"><dt className="text-steel">Diagnostic approfondi déjà réglé (déduit)</dt><dd className="tabular-nums">− {money(deduction)}</dd></div>}
            {num(support) > 0 && <div className="flex justify-between gap-4"><dt className="text-steel">Part prise en charge par BeCare</dt><dd className="tabular-nums">− {money(num(support))}</dd></div>}
            <div className="flex justify-between gap-4 text-[17px] font-bold"><dt>Total</dt><dd className="tabular-nums">{money(Math.max(0, total))}</dd></div>
          </dl>
        </div>
      </Panel>

      <Panel title="Acompte et échéances" aside={<span className={cn('text-[14.5px] font-semibold tabular-nums', left === 0 ? 'text-[#1F6B4A]' : 'text-ember')}>{left === 0 ? 'Le compte est bon' : left > 0 ? `Reste à répartir : ${money(left)}` : `Dépasse de ${money(-left)}`}</span>}>
        <p className="px-5 pt-4 text-[14.5px] leading-relaxed text-steel">La première ligne est réglée à l’acceptation. Le client paie les suivantes dans l’ordre, en ligne, par virement ou en espèces.</p>
        <ul className="divide-y divide-line">
          {steps.map((s, i) => (
            <li key={i} className="grid grid-cols-[minmax(0,1fr)_2.75rem] gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_11rem_10rem_2.75rem] sm:items-end">
              <label className={label}>Libellé<input required maxLength={120} value={s.label} onChange={(e) => setStep(i, { label: e.target.value })} className={input} /></label>
              <label className={cn(label, 'col-start-1 sm:col-start-auto')}>Montant (FCFA)<input required inputMode="numeric" pattern="[0-9 ]+" value={s.amount} onChange={(e) => setStep(i, { amount: e.target.value })} className={cn(input, 'tabular-nums')} /></label>
              <label className={cn(label, 'col-start-1 sm:col-start-auto')}>{i === 0 ? 'Date (facultatif)' : 'Avant le (facultatif)'}<input type="date" value={s.due} onChange={(e) => setStep(i, { due: e.target.value })} className={input} /></label>
              <button type="button" aria-label={`Retirer l’échéance ${i + 1}`} disabled={steps.length === 1} onClick={() => setSteps(steps.filter((_, n) => n !== i))} className={cn(remove, 'col-start-2 row-start-1 self-end sm:col-start-auto sm:row-start-auto')}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-x-6 border-t border-line px-5 py-3">
          <button type="button" onClick={() => setSteps([...steps, { label: `Échéance ${steps.length}`, amount: left > 0 ? String(left) : '', due: '' }])} className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-ember"><Plus size={17} /> Ajouter une échéance</button>
          {left > 0 && <button type="button" onClick={() => setStep(steps.length - 1, { amount: String(num(steps[steps.length - 1].amount) + left) })} className="inline-flex min-h-11 items-center text-[15px] font-semibold text-steel hover:text-night">Mettre le reste sur la dernière</button>}
        </div>
      </Panel>

      <Panel title="Conditions">
        <div className="p-5"><textarea rows={4} maxLength={5000} value={notes} onChange={(e) => setNotes(e.target.value)} aria-label="Conditions" placeholder="Délais, ce qui est inclus ou non… Visible par le client." className={cn(field, 'py-2.5')} /></div>
      </Panel>
      <button type="submit" disabled={busy || left !== 0 || total <= 0} className={buttonClass('primary', cn(small, 'min-h-12'))}>{submitLabel}</button>
    </form>
  );
}
