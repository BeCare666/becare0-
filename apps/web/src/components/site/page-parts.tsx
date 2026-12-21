import { ArrowLeft, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button';
import type { Dict } from '@/i18n';
import { lp, type Lang } from '@/i18n/config';
import type { Brief } from '@/lib/content';
import { contentIcon, type NavItem } from '@/lib/nav';

/** En-tête commun : bande sombre, titre, accroche, lien de retour éventuel. */
export function PageHead({ title, text, back, meta, children }: { title: string; text?: string; back?: { href: string; label: string }; meta?: string; children?: React.ReactNode }) {
  return (
    <section className="bg-night text-mist">
      <div className="wrap py-14 lg:py-20">
        {back && <Link href={back.href} className="mb-8 inline-flex min-h-8 items-center gap-2 text-[15px] font-medium text-haze hover:text-mist"><ArrowLeft size={16} /> {back.label}</Link>}
        <h1 className="title-page max-w-4xl">{title}</h1>
        {text && <p className="mt-6 max-w-2xl text-[18px] leading-relaxed text-haze lg:text-[19px]">{text}</p>}
        {meta && <p className="mt-6 text-[15px] text-haze">{meta}</p>}
        {children}
      </div>
    </section>
  );
}

/** Solutions et secteurs : lignes pleine largeur avec icône. */
export function RowLinks({ items, lang, more }: { items: NavItem[]; lang: Lang; more: string }) {
  return (
    <ul className="border-b border-line">
      {items.map((s) => {
        const Icon = s.icon;
        return (
          <li key={s.href} className="border-t border-line">
            <Link href={lp(lang, s.href)} className="group grid gap-x-8 gap-y-3 py-9 sm:grid-cols-[3rem_minmax(0,1fr)] lg:grid-cols-[3rem_minmax(0,4fr)_minmax(0,6fr)_auto] lg:items-center">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-night text-mist transition-colors group-hover:bg-flame group-hover:text-night"><Icon size={22} strokeWidth={1.8} /></span>
              <h2 className="text-[27px] font-bold leading-tight tracking-[-0.03em] lg:text-[31px]">{s.title}</h2>
              <p className="text-[17px] leading-relaxed text-steel sm:col-start-2 lg:col-start-auto">{s.text}</p>
              <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-ember sm:col-start-2 lg:col-start-auto">{more} <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function RowList({ items, base, lang, more }: { items: Brief[]; base: string; lang: Lang; more: string }) {
  return <RowLinks lang={lang} more={more} items={items.map((s) => ({ href: `${base}/${s.slug}`, title: s.title, text: s.excerpt, icon: contentIcon(s.icon ?? '') }))} />;
}

/** Articles et réalisations. Sans image, la carte reste typographique : pas d'illustration de remplissage. */
export function CardGrid({ items, base, lang, more, heading: H = 'h2' }: { items: Brief[]; base: string; lang: Lang; more: string; heading?: 'h2' | 'h3' }) {
  return (
    <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {items.map((a) => (
        <li key={a.id}>
          <Link href={lp(lang, `${base}/${a.slug}`)} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-night">
            {a.coverUrl && <span className="relative block aspect-[16/9]"><Image src={a.coverUrl} alt="" fill sizes="(min-width: 1024px) 400px, (min-width: 768px) 50vw, 100vw" className="object-cover" /></span>}
            <span className="flex flex-1 flex-col p-7">
              {(a.client || a.duration) && <span className="mb-2 text-[15px] text-steel">{a.client || a.duration}</span>}
              <H className="text-[23px] font-bold leading-snug tracking-[-0.025em]">{a.title}</H>
              <span className="mb-7 mt-3 text-[16px] leading-relaxed text-steel">{a.excerpt}</span>
              <span className="mt-auto inline-flex items-center gap-2 text-[15px] font-semibold text-ember">{more} <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Colonne d'appel des pages de détail. */
export function ContactAside({ d, lang }: { d: Dict; lang: Lang }) {
  return (
    <aside className="self-start rounded-2xl bg-fog p-7">
      <p className="font-display text-[22px] font-bold tracking-tight">{d.pages.aside.title}</p>
      <p className="mt-2.5 text-[16px] leading-relaxed text-steel">{d.pages.aside.text}</p>
      <ButtonLink href={lp(lang, '/contact')} variant="dark" className="mt-6 w-full">{d.nav.groups.company.items.contact[1]}</ButtonLink>
    </aside>
  );
}

export const Empty = ({ children }: { children: React.ReactNode }) => <p className="max-w-xl text-[18px] leading-relaxed text-steel">{children}</p>;
