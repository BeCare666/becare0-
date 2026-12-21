import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { Dict } from '@/i18n';
import { lp, type Lang } from '@/i18n/config';
import type { Brief } from '@/lib/content';

type T = Dict['pages']['work'];
interface Item { key: string; href: string; name: string; tag: string; excerpt: string; result?: string; image?: string | null }

/** La plateforme BeCare d'abord, puis les projets publiés dans l'admin. Seule, elle occupe toute la largeur. */
export function WorkGrid({ t, lang, cases, heading: H = 'h3' }: { t: T; lang: Lang; cases: Brief[]; heading?: 'h2' | 'h3' }) {
  const items: Item[] = [
    { key: 'becare', href: '/realisations#becare', name: t.own.name, tag: `${t.own.sector} · ${t.own.country}`, excerpt: t.own.excerpt, result: t.own.result, image: `/plateforme/espace-${lang}-1.webp` },
    ...cases.slice(0, 5).map((c) => ({ key: c.id, href: `/realisations/${c.slug}`, name: c.title, tag: c.client ?? '', excerpt: c.excerpt, image: c.coverUrl })),
  ];
  const alone = items.length === 1;
  return (
    <ul className={alone ? 'grid' : 'grid gap-5 md:grid-cols-2 lg:grid-cols-3'}>
      {items.map((x) => (
        <li key={x.key}>
          <Link href={lp(lang, x.href)} className={`group flex h-full flex-col overflow-hidden rounded-2xl bg-white ${alone ? 'lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {x.image && <img src={x.image} alt="" loading="lazy" className="aspect-[8/5] w-full border-b border-line object-cover object-top" />}
            <span className="flex flex-1 flex-col p-6 lg:p-7">
              <span className="text-[15px] text-steel">{x.tag}</span>
              <H className="mt-1.5 text-[23px] font-bold leading-snug tracking-tight">{x.name}</H>
              <span className="mt-2 text-[16.5px] leading-relaxed text-steel">{x.excerpt}</span>
              {x.result && <span className="mt-4 text-[16px]">{x.result}</span>}
              <span className="mt-auto inline-flex items-center gap-2 pt-6 text-[15px] font-semibold text-ember">{t.visit} <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Étude de cas : problème, mise en place, résultat chiffré, témoignage. Une partie non remplie n'apparaît pas. */
export function Study({ t, id, item, children }: { t: T; id?: string; item: T['own']; children?: React.ReactNode }) {
  return (
    <article id={id} className="scroll-mt-28">
      <p className="text-[16px] text-steel">{[item.sector, item.country].filter(Boolean).join(' · ')}</p>
      <h2 className="title-section mt-2">{item.name}</h2>
      {children}
      <dl className="mt-9 border-b border-line">
        {t.parts.map((part, i) => item.study[i] && (
          <div key={part} className="grid gap-x-10 gap-y-2 border-t border-line py-7 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
            <dt className="font-display text-[23px] font-bold leading-snug tracking-tight">{part}</dt><dd className="max-w-2xl text-[17px] leading-relaxed text-steel">{item.study[i]}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
