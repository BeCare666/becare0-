'use client';

import { useState } from 'react';
import type { Dict } from '@/i18n';
import { cn } from '@/lib/cn';
import { Screens, type Scene } from './screens';

const ORDER: Scene[] = ['diagnostic', 'devis', 'espace', 'pilotage'];

/** Visite de la plateforme : quatre écrans réels, un titre et une phrase chacun. */
export function Platform({ t, lang }: { t: Dict['platform']; lang: string }) {
  const [tab, setTab] = useState(0);
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,9fr)] lg:gap-14">
      <div className="min-w-0">
        <h2 className="title-section">{t.title}</h2>
        <ul className="mt-8 flex gap-2 overflow-x-auto pb-1 lg:mt-10 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
          {t.items.map(([title, text], i) => (
            <li key={title} className="shrink-0 lg:shrink">
              <button type="button" aria-pressed={i === tab} onClick={() => setTab(i)} className={cn('min-h-11 w-full rounded-xl px-4 text-left transition-colors lg:px-5 lg:py-3.5', i === tab ? 'bg-night-2 text-mist' : 'text-haze hover:text-mist')}>
                <span className="block font-display text-[17px] font-bold tracking-tight lg:text-[22px]">{title}</span>
                <span className={cn('mt-1 hidden text-[16px] leading-snug text-haze', i === tab && 'lg:block')}>{text}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[16px] leading-snug text-haze lg:hidden" aria-live="polite">{t.items[tab][1]}</p>
      </div>
      <div className="min-w-0">
        <Screens key={ORDER[tab]} scene={ORDER[tab]} lang={lang} alt={t.items[tab].join('. ')} pause={t.pause} play={t.play} />
        <p className="mt-4 text-[14.5px] text-haze">{t.note}</p>
      </div>
    </div>
  );
}
