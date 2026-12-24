'use client';

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import Link from 'next/link';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { APPOINTMENTS, STATUSES, type AppointmentStatus, type Status } from '@/lib/admin';
import { cn } from '@/lib/cn';

export const field = 'w-full rounded-lg border border-steel/50 bg-white px-3 text-[15px] min-h-11';
export const small = 'min-h-10 rounded-lg px-4 text-[14.5px]';

export function PageTitle({ title, text, back, children }: { title: string; text?: string; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        {back && <Link href={back.href} className="mb-2 inline-flex min-h-8 items-center gap-1 text-[14.5px] font-medium text-steel hover:text-night"><ChevronLeft size={16} /> {back.label}</Link>}
        <h1 className="break-words text-[30px] font-bold leading-tight tracking-[-0.03em] lg:text-[36px]">{title}</h1>
        {text && <p className="mt-1.5 text-[15.5px] text-steel">{text}</p>}
      </div>
      {children && <div className="flex max-w-full flex-wrap items-center gap-2.5">{children}</div>}
    </div>
  );
}

export function Panel({ title, aside, className, children }: { title?: string; aside?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn('rounded-2xl border border-line bg-white', className)}>
      {title && <div className="flex min-h-14 items-center justify-between gap-4 border-b border-line px-5 py-3"><h2 className="text-[18px] font-bold tracking-tight">{title}</h2>{aside}</div>}
      {children}
    </section>
  );
}

const TONES: Record<Status | AppointmentStatus, string> = {
  NEW: 'bg-flame text-night', CONTACTED: 'bg-fog text-night', QUALIFIED: 'bg-fog text-night', PROPOSAL: 'bg-night text-mist', WON: 'bg-[#1F6B4A] text-white', LOST: 'bg-white text-steel ring-1 ring-inset ring-line',
  REQUESTED: 'bg-flame text-night', CONFIRMED: 'bg-night text-mist', DONE: 'bg-fog text-night', CANCELLED: 'bg-white text-steel ring-1 ring-inset ring-line',
};
export const Badge = ({ status }: { status: Status | AppointmentStatus }) => <span className={cn('inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-[13px] font-semibold', TONES[status])}>{{ ...STATUSES, ...APPOINTMENTS }[status]}</span>;

const PILL: Record<string, string> = {
  DRAFT: 'bg-fog text-night', SENT: 'bg-flame text-night', ACCEPTED: 'bg-night text-mist', REFUSED: 'bg-white text-steel ring-1 ring-inset ring-line', PAID: 'bg-[#1F6B4A] text-white', CANCELLED: 'bg-white text-steel ring-1 ring-inset ring-line',
  PENDING: 'bg-fog text-night', SUCCEEDED: 'bg-[#1F6B4A] text-white', FAILED: 'bg-white text-steel ring-1 ring-inset ring-line',
  PENDING_PAYMENT: 'bg-fog text-night', DONE: 'bg-[#1F6B4A] text-white',
  VALID: 'bg-[#1F6B4A] text-white', INVALID: 'bg-white text-ember ring-1 ring-inset ring-ember', NO_MX: 'bg-white text-ember ring-1 ring-inset ring-ember', UNKNOWN: 'bg-fog text-night', UNCHECKED: 'bg-fog text-night',
  SIGNED: 'bg-[#1F6B4A] text-white', NOT_INTERESTED: 'bg-white text-steel ring-1 ring-inset ring-line', REPLIED: 'bg-flame text-night', MEETING: 'bg-night text-mist', PROPOSAL: 'bg-night text-mist', FOLLOW_UP: 'bg-flame text-night',
};
/** Statut d'un devis, d'un paiement ou d'une commande. */
export const Pill = ({ status, label }: { status: string; label: string }) => <span className={cn('inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-[13px] font-semibold', PILL[status] ?? 'bg-fog text-night')}>{label}</span>;

/** Chargement, erreur ou liste vide. `null` quand il y a quelque chose à afficher. */
export function State({ error, loading, empty, retry }: { error: string; loading: boolean; empty?: string | false; retry: () => void }) {
  if (error) return <div role="alert" className="px-5 py-8 text-[15.5px]"><p>{error}</p><button type="button" onClick={retry} className={buttonClass('outline', `mt-4 ${small}`)}>Réessayer</button></div>;
  if (loading) return <p role="status" className="px-5 py-8 text-[15.5px] text-steel">Chargement…</p>;
  return empty ? <p className="px-5 py-8 text-[15.5px] leading-relaxed text-steel">{empty}</p> : null;
}

export interface Column<T> { label: string; cell: (row: T) => React.ReactNode; className?: string }
/** Tableau sur grand écran, cartes sous 768 px. La première colonne sert de titre à la carte. */
export function DataTable<T extends { id: string }>({ rows, columns }: { rows: T[]; columns: Column<T>[] }) {
  return (
    <table className="block w-full text-left text-[15px] md:table">
      <thead className="hidden md:table-header-group"><tr className="border-b border-line text-[13.5px] text-steel">{columns.map((c) => <th key={c.label} scope="col" className="px-5 py-3 font-medium">{c.label}</th>)}</tr></thead>
      <tbody className="block divide-y divide-line md:table-row-group">
        {rows.map((r) => (
          <tr key={r.id} className="block px-5 py-4 md:table-row md:p-0 md:hover:bg-mist">
            {columns.map((c, i) => (
              <td key={c.label} className={cn('md:table-cell md:px-5 md:py-3.5 md:align-middle', i === 0 ? 'block pb-1.5' : 'flex items-center justify-between gap-4 py-1', c.className)}>
                {i > 0 && <span className="shrink-0 text-[14px] text-steel md:hidden">{c.label}</span>}{c.cell(r)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const SIZE = 25;
export function Pager({ page, total, go }: { page: number; total: number; go: (p: number) => void }) {
  const last = Math.max(1, Math.ceil(total / SIZE));
  if (last === 1) return null;
  const b = 'grid h-11 w-11 place-items-center rounded-lg border border-line hover:border-night disabled:opacity-40 disabled:hover:border-line';
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-3 text-[14.5px] text-steel">
      <span className="tabular-nums">Page {page} sur {last} · {total} au total</span>
      <span className="flex gap-2">
        <button type="button" aria-label="Page précédente" disabled={page <= 1} onClick={() => go(page - 1)} className={b}><ChevronLeft size={18} /></button>
        <button type="button" aria-label="Page suivante" disabled={page >= last} onClick={() => go(page + 1)} className={b}><ChevronRight size={18} /></button>
      </span>
    </div>
  );
}

/** Onglets de filtre. */
export function Tabs<T extends string>({ value, options, set, label }: { value: T; options: [T, string][]; set: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-fog p-1">
      {options.map(([v, text]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => set(v)} className={cn('min-h-10 shrink-0 rounded-lg px-3.5 text-[14.5px] font-semibold', v === value ? 'bg-white text-night' : 'text-steel hover:text-night')}>{text}</button>)}
    </div>
  );
}

/** Fenêtre modale sur <dialog> natif. `locked` : ni Échap ni clic à côté ne la ferment, pour ne pas perdre un long texte. */
export function Dialog({ open, onClose, title, wide, locked, children }: { open: boolean; onClose: () => void; title: string; wide?: boolean; locked?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (open && !d?.open) d?.showModal(); if (!open && d?.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title} onCancel={(e) => { if (locked && e.target === ref.current) e.preventDefault(); }} onClick={(e) => { if (!locked && e.target === ref.current) onClose(); }}
      className={cn('m-auto rounded-2xl bg-white p-0 text-night backdrop:bg-night/60', wide ? 'w-[min(48rem,calc(100vw-2rem))]' : 'w-[min(34rem,calc(100vw-2rem))]')}>
      {open && (
        <div className="p-6">
          <div className="mb-5 flex items-start justify-between gap-4"><h2 className="text-[22px] font-bold leading-tight tracking-tight">{title}</h2><button type="button" aria-label="Fermer" onClick={onClose} className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-fog"><X size={19} /></button></div>
          {children}
        </div>
      )}
    </dialog>
  );
}

const ToastCtx = createContext<(text: string, bad?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [t, setT] = useState<{ text: string; bad?: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => { const l = layer.current; if (l?.matches(':popover-open')) l.hidePopover(); if (t) l?.showPopover(); }, [t]);
  const show = useCallback((text: string, bad?: boolean) => { clearTimeout(timer.current); setT({ text, bad }); timer.current = setTimeout(() => setT(null), bad ? 8000 : 4000); }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {/* popover : reste au-dessus d'une fenêtre modale ouverte */}
      <div ref={layer} popover="manual" role="status" className="pointer-events-none fixed inset-x-4 bottom-auto top-5 m-0 w-auto border-0 bg-transparent p-0 text-center">
        {t && <p className={cn('inline-block rounded-xl px-5 py-3.5 text-[15px] font-semibold shadow-lg', t.bad ? 'bg-white text-ember ring-2 ring-ember' : 'bg-night text-mist ring-1 ring-night-line')}>{t.text}</p>}
      </div>
    </ToastCtx.Provider>
  );
}

/** Lance une action, annonce le résultat, bloque le double clic. Renvoie true si elle a réussi. */
export function useAction() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (action: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    try { await action(); if (done) toast(done); return true; } catch (e) { toast((e as Error).message, true); return false; } finally { setBusy(false); }
  }, [toast]);
  return { busy, run };
}

/** Barres horizontales : les 8 plus grandes valeurs, de la plus grande à la plus petite. */
export function Bars({ data, empty, format = String }: { data: [string, number][]; empty: string; format?: (n: number) => string }) {
  const rows = data.filter(([, n]) => n > 0);
  if (!rows.length) return <p className="px-5 py-6 text-[15px] text-steel">{empty}</p>;
  const max = Math.max(...rows.map(([, n]) => n));
  return (
    <ul className="space-y-4 p-5">
      {rows.sort((a, b) => b[1] - a[1]).slice(0, 8).map(([label, n]) => (
        <li key={label}><div className="flex justify-between gap-4 text-[15px]"><span className="min-w-0 break-words">{label}</span><b className="tabular-nums">{format(n)}</b></div><div className="mt-1.5 h-2 rounded-full bg-fog"><div className="h-2 rounded-full bg-night" style={{ width: `${(n / max) * 100}%` }} /></div></li>
      ))}
    </ul>
  );
}
