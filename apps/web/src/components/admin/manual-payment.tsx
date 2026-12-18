'use client';

import { useEffect, useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { beninDay, beninIso, money } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { Dialog, field, useAction } from './ui';

export interface ManualTarget { installmentId?: string; deepDiagnosticId?: string; label: string; client: string; max: number; fixed?: boolean }
const label = 'block text-[15px] font-medium';
const input = cn(field, 'mt-1.5 font-normal');

/** Virement ou espèces reçus : enregistrés par l'équipe, un reçu numéroté part au client. */
export function ManualPayment({ target, onClose, onDone }: { target: ManualTarget | null; onClose: () => void; onDone: () => Promise<void> }) {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [form, setForm] = useState({ method: 'TRANSFER', amount: '', date: beninDay(), note: '' });
  useEffect(() => { if (target) setForm({ method: 'TRANSFER', amount: String(target.max), date: beninDay(), note: '' }); }, [target]);
  return (
    <Dialog open={!!target} onClose={onClose} title="Enregistrer un paiement">
      {target && (
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault();
          const ok = await run(async () => {
            await call('/admin/payments', { body: { installmentId: target.installmentId, deepDiagnosticId: target.deepDiagnosticId, amount: Number(form.amount), method: form.method, paidAt: beninIso(form.date, '12:00'), note: form.note || undefined } });
            await onDone();
          }, `Paiement enregistré. Le reçu part à ${target.client}.`);
          if (ok) onClose();
        }}>
          <p className="text-[15.5px]"><b>{target.label}</b> · reste {money(target.max)}</p>
          <fieldset><legend className={label}>Moyen</legend>
            <div className="mt-1.5 flex gap-2.5">{[['TRANSFER', 'Virement'], ['CASH', 'Espèces']].map(([v, t]) => (
              <label key={v} className={cn('flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg border text-[15px] font-semibold', form.method === v ? 'border-night bg-night text-mist' : 'border-line bg-white')}>
                <input type="radio" name="method" value={v} checked={form.method === v} onChange={() => setForm({ ...form, method: v })} className="sr-only" />{t}
              </label>))}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>Montant (FCFA)<input type="number" required min={1} max={target.max} readOnly={target.fixed} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={cn(input, 'tabular-nums')} /></label>
            <label className={label}>Reçu le<input type="date" required max={beninDay()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={input} /></label>
          </div>
          <label className={label}>Note (facultatif)<input maxLength={1000} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Référence du virement, personne qui a remis l’argent…" className={input} /></label>
          <p className="text-[14.5px] leading-relaxed text-steel">Enregistrez seulement un paiement réellement reçu. Un reçu numéroté est envoyé au client et ne peut pas être annulé.</p>
          <button type="submit" disabled={busy} className={buttonClass('primary', 'w-full')}>Enregistrer et envoyer le reçu</button>
        </form>
      )}
    </Dialog>
  );
}
