'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Dict } from '@/i18n';
import { cn } from '@/lib/cn';
import { euros, fcfa } from '@/lib/price';
import { useSite } from '@/lib/site-context';

type T = Dict['pages']['pricing'];
type Key = keyof T['items'];
const PROJECTS: Key[] = ['express', 'audit', 'sprint', 'pack'];
const TOOLS: Key[] = ['site', 'shop', 'custom'];
const PLANS: Key[] = ['essential', 'steering', 'partner'];

/** Grille des tarifs. Les deux monnaies ont chacune leurs prix : rien n'est converti. */
export function Pricing({ t }: { t: T }) {
  const { lang, href } = useSite();
  const [cur, setCur] = useState<'xof' | 'eur'>('eur');
  // Euros pour tous les pays, FCFA d'emblée pour un visiteur situé en Afrique.
  useEffect(() => { if (Intl.DateTimeFormat().resolvedOptions().timeZone?.startsWith('Africa/')) setCur('xof'); }, []);
  const price = (key: Key) => { const [, , xof, eur] = t.items[key]; return cur === 'xof' ? fcfa(Number(xof), lang) : euros(Number(eur), lang); };

  const rows = (title: string, keys: Key[]) => (
    <section className="grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,9fr)]">
      <h2 className="text-[27px] font-bold leading-tight tracking-[-0.03em] lg:text-[31px]">{title}</h2>
      <ul className="border-b border-line">
        {keys.map((k) => (
          <li key={k} className="grid gap-x-10 gap-y-3 border-t border-line py-7 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div>
              <h3 className="text-[21px] font-bold leading-snug tracking-tight">{t.items[k][0]}</h3>
              <p className="mt-1.5 max-w-lg text-[16.5px] leading-relaxed text-steel">{t.items[k][1]}</p>
            </div>
            {k === 'express'
              ? <p className="sm:text-right"><span className="block font-display text-[28px] font-bold tracking-tight">{t.free}</span><Link href={href('/diagnostic')} className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-ember">{t.start} <ArrowRight size={16} /></Link></p>
              : <p className="sm:text-right"><span className="block text-[15px] text-steel">{t.from}</span><span className="block whitespace-nowrap font-display text-[28px] font-bold tabular-nums tracking-tight">{price(k)}</span></p>}
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <>
      <div className="wrap space-y-16 py-14 lg:space-y-20 lg:py-20">
        <div role="group" aria-label={t.currency} className="inline-flex gap-1 rounded-xl bg-fog p-1">
          {([['eur', 'EUR'], ['xof', 'FCFA']] as const).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={cur === k} onClick={() => setCur(k)} className={cn('min-h-11 rounded-lg px-6 text-[15px] font-semibold transition-colors', cur === k ? 'bg-night text-mist' : 'text-steel hover:text-night')}>{label}</button>
          ))}
        </div>
        {rows(t.projects, PROJECTS)}
        {rows(t.tools, TOOLS)}
      </div>
      <section className="bg-white"><div className="wrap py-16 lg:py-24">
        <h2 className="title-section">{t.plans}</h2>
        <ul className="mt-10 grid gap-4 lg:grid-cols-3">
          {PLANS.map((k) => (
            <li key={k} className="flex flex-col rounded-2xl bg-mist p-7">
              <h3 className="text-[23px] font-bold tracking-tight">{t.items[k][0]}</h3>
              <p className="mb-7 mt-2 text-[16.5px] leading-relaxed text-steel">{t.items[k][1]}</p>
              <p className="mt-auto"><span className="block text-[15px] text-steel">{t.from}</span><span className="block font-display text-[30px] font-bold tabular-nums tracking-tight">{price(k)}</span><span className="block text-[15px] text-steel">{t.month}</span></p>
            </li>
          ))}
        </ul>
      </div></section>
    </>
  );
}
