'use client';

import { CalendarClock, Layers, TrendingUp, Trophy, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Figure } from '@/lib/content';

/** L'icône suit le libellé saisi dans l'admin, en français ou en anglais. */
const ICONS = [[/client|customer/i, Users], [/proje[ct]t?/i, Layers], [/ann[ée]e|\ban|year/i, CalendarClock], [/prix|award|prize|distinction/i, Trophy]] as const;
const iconOf = (label: string) => ICONS.find(([re]) => re.test(label))?.[1] ?? TrendingUp;

/** Chiffres gérés dans Admin › Réalisations et chiffres. Rien de publié : rien d'affiché. */
export function KeyFigures({ items, title }: { items: Figure[] | null; title: string }) {
  const box = useRef<HTMLDListElement>(null);
  // Le serveur écrit la vraie valeur ; les rouleaux ne repartent de zéro que si l'animation est possible.
  const [state, setState] = useState<'still' | 'wait' | 'go'>('still');
  useEffect(() => {
    if (!box.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setState('wait');
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setState('go'); o.disconnect(); } }, { threshold: 0.3 });
    o.observe(box.current);
    return () => o.disconnect();
  }, []);
  if (!items?.length) return null;
  return (
    <section aria-label={title} className="bg-white">
      <dl ref={box} data-state={state} className="figures wrap grid grid-cols-2 gap-3 py-14 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none lg:gap-4 lg:py-20">
        {items.map((f, i) => {
          const Icon = iconOf(f.label);
          return (
            <div key={f.id} style={{ '--n': i } as React.CSSProperties} className="relative flex min-h-60 min-w-0 flex-col-reverse max-lg:odd:last:col-span-2 justify-start overflow-hidden rounded-2xl bg-night p-5 text-mist lg:min-h-80 lg:p-7">
              <dt className="mt-3 break-words text-[16px] leading-snug text-haze lg:text-[18px]">{f.label}</dt>
              <dd className="mt-auto font-display text-[56px] font-bold leading-none tracking-[-0.04em] max-sm:text-[min(11.5vw,46px)] lg:text-[84px]">
                <span className="sr-only">{f.value}</span>
                <span aria-hidden className="flex">{[...f.value].map((ch, k) => /\d/.test(ch)
                  ? <span key={k} className="h-[1em] overflow-hidden"><span className="reel block" style={{ '--d': 10 + Number(ch), '--k': k } as React.CSSProperties}>{Array.from({ length: 20 }, (_, d) => <span key={d} className="block h-[1em] text-center tabular-nums">{d % 10}</span>)}</span></span>
                  : <span key={k} className="whitespace-pre">{ch}</span>)}</span>
              </dd>
              <span aria-hidden className="absolute right-[-30px] top-[-30px] grid h-40 w-40 place-items-center lg:right-[-34px] lg:top-[-34px] lg:h-56 lg:w-56">
                <span className="radar absolute inset-0 rounded-full border border-flame" /><span className="radar absolute inset-0 rounded-full border border-flame" style={{ '--r': 1 } as React.CSSProperties} />
                <span className="orbiting absolute inset-[14%] rounded-full border border-dashed border-haze/40"><span className="absolute -left-1 top-1/2 h-2 w-2 rounded-full bg-flame" /></span>
                <Icon strokeWidth={1.5} className="icon-draw h-11 w-11 text-flame-2 lg:h-16 lg:w-16" />
              </span>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
