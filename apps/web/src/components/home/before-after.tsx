'use client';

import { Check, Hand } from 'lucide-react';
import { useState } from 'react';
import type { Dict } from '@/i18n';
import { cn } from '@/lib/cn';

/** La même commande, à la main ou automatisée. Le compteur est le vrai nombre de lignes restantes, pas une statistique. */
export function BeforeAfter({ t }: { t: Dict['before'] }) {
  const [auto, setAuto] = useState(false);
  const steps = auto ? t.autoSteps : t.steps;
  const left = auto ? 0 : t.steps.length;
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
      <div>
        <h2 className="title-section">{t.title}</h2>
        <p className="mt-5 max-w-md text-[17px] leading-relaxed text-steel">{t.text}</p>
        <div className="mt-8 inline-flex gap-1 rounded-xl bg-fog p-1">
          {[false, true].map((v) => (
            <button key={String(v)} type="button" aria-pressed={auto === v} onClick={() => setAuto(v)}
              className={cn('min-h-11 rounded-lg px-5 text-[15px] font-semibold transition-colors', auto === v ? 'bg-night text-mist' : 'text-steel hover:text-night')}>{v ? t.automated : t.manual}</button>
          ))}
        </div>
        <p className="mt-8 flex items-end gap-4" aria-live="polite">
          <span className={cn('font-display text-[112px] font-bold leading-[.8] tracking-[-0.06em] tabular-nums lg:text-[160px]', auto && 'text-ember')}>{left}</span>
          <span className="max-w-24 pb-1 text-[17px] font-semibold leading-tight">{left ? t.left : t.leftNone}</span>
        </p>
      </div>
      <ol className="self-start divide-y divide-line border-y border-line">
        {steps.map((s, i) => {
          const done = auto;
          return (
            <li key={i} className="flex min-h-16 items-center gap-4 py-3">
              <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-colors duration-300', done ? 'bg-fog text-steel' : 'bg-flame text-night')} style={{ transitionDelay: `${i * 50}ms` }}>
                {done ? <Check size={18} /> : <Hand size={18} />}
              </span>
              <span className={cn('flex-1 text-[17px] transition-colors duration-300', done ? 'text-steel' : 'font-semibold')}>{s}</span>
              <span className="text-[14px] text-steel">{done ? t.done : t.you}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
