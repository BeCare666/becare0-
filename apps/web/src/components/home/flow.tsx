'use client';

import { Check, Cog, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Dict } from '@/i18n';
import { cn } from '@/lib/cn';

/** « Commande en ligne » se déroule du début à la fin sans intervention : sa dernière étape n'est pas une décision. */
const ALL_AUTO = 3;

/** Un circuit d'automatisation qui se déroule : déclencheur, gestes automatiques, puis la décision humaine en orange. */
export function Flow({ t }: { t: Dict['flow'] }) {
  const [tab, setTab] = useState(0);
  const [auto, setAuto] = useState(false);
  // Les exemples défilent seuls jusqu'au premier choix du visiteur.
  useEffect(() => { setAuto(!matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);
  useEffect(() => {
    if (!auto) return;
    const timer = setInterval(() => { if (!document.hidden) setTab((i) => (i + 1) % t.items.length); }, 6000);
    return () => clearInterval(timer);
  }, [auto, t.items.length]);
  return (
    <div role="group" aria-label={t.label} className="w-full">
      <div className="inline-flex flex-wrap gap-1 rounded-xl bg-night-2 p-1">
        {t.items.map((it, i) => (
          <button key={it.tab} type="button" aria-pressed={i === tab} onClick={() => { setAuto(false); setTab(i); }}
            className={cn('min-h-11 rounded-lg px-4 text-[14px] font-semibold transition-colors', i === tab ? 'bg-mist text-night' : 'text-haze hover:text-mist')}>{it.tab}</button>
        ))}
      </div>
      {/* Les exemples occupent la même case : la page ne bouge pas quand ils changent. */}
      <div className="mt-5 grid" aria-live={auto ? 'off' : 'polite'}>
      {t.items.map(({ tab: name, steps }, n) => (
      <ol key={`${name}-${n === tab}`} aria-hidden={n !== tab || undefined} className={cn('col-start-1 row-start-1', n !== tab && 'invisible')}>
        {steps.map((s, i) => {
          const human = i === steps.length - 1 && n !== ALL_AUTO;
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
      ))}
      </div>
    </div>
  );
}
