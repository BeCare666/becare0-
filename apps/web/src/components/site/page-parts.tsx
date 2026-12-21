import { ArrowLeft, ArrowRight } from 'lucide-react';
import Image from 'next/image'; // Les photos du dossier public sont déjà réduites : servies telles quelles (unoptimized).
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button';
import type { Dict } from '@/i18n';
import { lp, type Lang } from '@/i18n/config';
import type { Brief } from '@/lib/content';
import type { NavItem } from '@/lib/nav';
import { photo } from '@/lib/photos';

/** En-tête commun : bande sombre, titre, accroche, lien de retour éventuel. La photo occupe tout le bord droit, sous le texte sur téléphone. */
export function PageHead({ title, text, back, meta, photo, children }: { title: string; text?: string; back?: { href: string; label: string }; meta?: string; photo?: string; children?: React.ReactNode }) {
  return (
    <section className="relative bg-night text-mist">
      <div className={photo ? 'wrap py-14 lg:flex lg:min-h-[30rem] lg:flex-col lg:justify-center lg:py-20 lg:[&>*]:max-w-[calc(54%-3rem)] lg:[&>a]:self-start' : 'wrap py-14 lg:py-20'}>
        {back && <Link href={back.href} className="mb-8 inline-flex min-h-8 items-center gap-2 text-[15px] font-medium text-haze hover:text-mist"><ArrowLeft size={16} /> {back.label}</Link>}
        <h1 className="title-page max-w-4xl">{title}</h1>
        {text && <p className="mt-6 max-w-2xl text-[18px] leading-relaxed text-haze lg:text-[19px]">{text}</p>}
        {meta && <p className="mt-6 text-[15px] text-haze">{meta}</p>}
        {children}
      </div>
      {photo && <div className="relative aspect-[16/10] overflow-hidden sm:aspect-[2/1] lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[46%]"><Image src={photo} unoptimized={photo.startsWith('/')} alt="" fill priority sizes="(min-width: 1024px) 46vw, 100vw" className="object-cover" /></div>}
    </section>
  );
}

/** Solutions, secteurs et métiers : une photo, un titre, une phrase. Les premières tuiles sont plus grandes pour que la dernière ligne soit toujours pleine. */
export function PhotoGrid({ items, lang, heading: H = 'h2' }: { items: Pick<NavItem, 'href' | 'title' | 'text'>[]; lang: Lang; heading?: 'h2' | 'h3' }) {
  const lead = [0, 4, 2][items.length % 3];
  return (
    <ul className="grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-6 lg:gap-x-6 lg:gap-y-16">
      {items.map((s, i) => {
        const big = i < lead;
        const src = photo(s.href);
        return (
          <li key={s.href} className={big ? 'lg:col-span-3' : 'lg:col-span-2'}>
            <Link href={lp(lang, s.href)} className="group block">
              {src && <span className={`relative block aspect-[4/3] overflow-hidden rounded-md bg-fog ${big ? 'lg:aspect-[16/10]' : ''}`}><Image src={src} unoptimized alt="" fill sizes={`(min-width: 1024px) ${big ? 620 : 405}px, (min-width: 640px) 50vw, 100vw`} className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" /></span>}
              <span className="mt-5 flex items-start justify-between gap-4 border-t border-night pt-4">
                <H className={`font-bold leading-tight tracking-[-0.03em] ${big ? 'text-[26px] lg:text-[32px]' : 'text-[24px]'}`}>{s.title}</H>
                <ArrowRight size={20} className="mt-1.5 shrink-0 text-ember transition-transform group-hover:translate-x-1" />
              </span>
              <span className="mt-2 block text-[16.5px] leading-relaxed text-steel">{s.text}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Fiches de l'admin présentées en photos. */
export function PhotoList({ items, base, lang, heading }: { items: Brief[]; base: string; lang: Lang; heading?: 'h2' | 'h3' }) {
  return <PhotoGrid lang={lang} heading={heading} items={items.map((s) => ({ href: `${base}/${s.slug}`, title: s.title, text: s.excerpt }))} />;
}

/** Articles, formations et réalisations. Sans image dans l'admin, la carte reçoit celle prévue pour la page ou sa rubrique. */
export function CardGrid({ items, base, lang, more, heading: H = 'h2' }: { items: Brief[]; base: string; lang: Lang; more: string; heading?: 'h2' | 'h3' }) {
  return (
    <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {items.map((a) => {
        const cover = base === '/realisations' ? a.coverUrl : photo(`${base}/${a.slug}`, a.coverUrl);
        return (
        <li key={a.id}>
          <Link href={lp(lang, `${base}/${a.slug}`)} className="group flex h-full flex-col overflow-hidden rounded-md border border-line bg-white transition-colors hover:border-night">
            {cover && <span className="relative block aspect-[16/10] overflow-hidden"><Image src={cover} unoptimized={cover.startsWith('/')} alt="" fill sizes="(min-width: 1024px) 400px, (min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" /></span>}
            <span className="flex flex-1 flex-col p-7">
              {(a.client || a.duration) && <span className="mb-2 text-[15px] text-steel">{a.client || a.duration}</span>}
              <H className="text-[23px] font-bold leading-snug tracking-[-0.025em]">{a.title}</H>
              <span className="mb-7 mt-3 text-[16px] leading-relaxed text-steel">{a.excerpt}</span>
              <span className="mt-auto inline-flex items-center gap-2 text-[15px] font-semibold text-ember">{more} <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></span>
            </span>
          </Link>
        </li>
        );
      })}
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
