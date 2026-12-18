'use client';

import { Check, Cog, Zap } from 'lucide-react';
import { useState } from 'react';
import type { Dict } from '@/i18n';
import { cn } from '@/lib/cn';

/** Un circuit d'automatisation qui se déroule : déclencheur, gestes automatiques, puis la décision humaine en orange. */
export function Flow({ t }: { t: Dict['flow'] }) {
  const [tab, setTab] = useState(0);
  const steps = t.items[tab].steps;
  return (
    <div role="group" aria-label={t.label} className="w-full">
      <div className="inline-flex gap-1 rounded-xl bg-night-2 p-1">
        {t.items.map((it, i) => (
          <button key={it.tab} type="button" aria-pressed={i === tab} onClick={() => setTab(i)}
            className={cn('min-h-10 rounded-lg px-4 text-[14px] font-semibold transition-colors', i === tab ? 'bg-mist text-night' : 'text-haze hover:text-mist')}>{it.tab}</button>
        ))}
      </div>
      <ol key={tab} className="mt-5" aria-live="polite">
        {steps.map((s, i) => {
          const human = i === steps.length - 1;
          const Icon = human ? Check : i === 0 ? Zap : Cog;
          return (
            <li key={s} style={{ '--i': i } as React.CSSProperties}>
              {i > 0 && <span aria-hidden className={cn('flow-wire ml-[37px] block h-6 w-0.5', human ? 'bg-flame' : 'bg-haze')} />}
              <div className={cn('flow-step flex items-center gap-4 rounded-2xl border p-4 pr-5', human ? 'border-flame bg-flame text-night' : 'border-haze/60 bg-night-2 text-mist')}>
                <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-xl', human ? 'bg-night text-flame-2' : 'bg-night text-haze')}><Icon size={20} strokeWidth={2} /></span>
                <span>
                  <span className="block text-[16px] font-semibold leading-snug">{s}</span>
                  <span className={cn('mt-0.5 block text-[13.5px]', human ? 'text-night' : 'text-haze')}>{human ? t.human : i === 0 ? t.trigger : t.auto}</span>
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
