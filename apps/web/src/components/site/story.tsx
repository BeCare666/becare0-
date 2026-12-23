import { ArrowRight, Check, Minus } from 'lucide-react';
import Link from 'next/link';
import { ButtonLink } from '@/components/ui/button';
import type { Dict } from '@/i18n';
import { lp, type Lang } from '@/i18n/config';
import type { StoryKey } from '@/i18n/stories.fr';
import { pageMeta } from '@/lib/page';
import { photo } from '@/lib/photos';
import { euros, fcfa } from '@/lib/price';
import { Blocks } from './markdown';
import { PageHead } from './page-parts';

type Story = Dict['pages']['stories'][StoryKey];
type PriceKey = keyof Dict['pages']['pricing']['items'];
const two = 'grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]';

/** Rubriques d'une page d'offre, toujours dans le même ordre. Une rubrique absente ne laisse aucune trace. */
export function StorySections({ s, t, lang }: { s: Story; t: Dict['pages']['story']; lang: Lang }) {
  return (
    <>
      {s.problem && (
        <section className="wrap py-16 lg:py-24"><div className={two}>
          <h2 className="title-section">{s.problem.title}</h2>
          <ul className="border-b border-line">{s.problem.items.map((x) => <li key={x} className="border-t border-line py-5 font-display text-[21px] font-semibold leading-snug tracking-tight lg:text-[24px]">{x}</li>)}</ul>
        </div></section>
      )}
      {s.cards && (
        <section className="bg-white"><div className="wrap py-16 lg:py-24">
          <h2 className="title-section max-w-3xl">{s.cards.title}</h2>
          <dl className={`mt-10 grid gap-x-14 ${s.cards.items.length === 3 ? 'lg:grid-cols-3' : 'md:grid-cols-2'}`}>
            {s.cards.items.map(([title, text]) => (
              <div key={title} className="border-t border-line py-7"><dt className="font-display text-[23px] font-bold leading-snug tracking-tight">{title}</dt><dd className="mt-2 text-[17px] leading-relaxed text-steel">{text}</dd></div>
            ))}
          </dl>
        </div></section>
      )}
      {s.steps && (
        <section className="wrap py-16 lg:py-24"><div className={two}>
          <h2 className="title-section">{s.steps.title}</h2>
          <ol>
            {s.steps.items.map(([title, text], i, all) => {
              const last = i === all.length - 1;
              return (
                <li key={title} className="relative pb-9 pl-16 last:pb-0">
                  {!last && <span aria-hidden className="absolute bottom-0 left-[21px] top-0 w-0.5 bg-night" />}
                  <span className={`absolute left-0 top-0 grid h-11 w-11 place-items-center rounded-full font-display text-[18px] font-bold ${last ? 'bg-flame' : 'bg-night text-mist'}`}>{i + 1}</span>
                  <h3 className="pt-1.5 text-[23px] font-bold leading-snug tracking-tight">{title}</h3>
                  <p className="mt-1.5 max-w-xl text-[17px] leading-relaxed text-steel">{text}</p>
                </li>
              );
            })}
          </ol>
        </div></section>
      )}
      {s.compare && (
        <section className="bg-white"><div className="wrap py-16 lg:py-24">
          <h2 className="title-section max-w-4xl">{s.compare.title}</h2>
          <div className="mt-10 grid gap-4 lg:grid-cols-2">
            {([[t.before, s.compare.before, Minus, 'bg-fog', 'text-steel'], [t.after, s.compare.after, Check, 'bg-night text-mist', 'text-flame-2']] as const).map(([label, items, Icon, box, icon]) => (
              <div key={label} className={`rounded-2xl p-7 lg:p-9 ${box}`}>
                <h3 className="text-[25px] font-bold tracking-tight">{label}</h3>
                <ul className="mt-5 space-y-4">{items.map((x) => <li key={x} className="flex gap-3.5 text-[17px] leading-relaxed"><Icon aria-hidden size={20} strokeWidth={2.4} className={`mt-1 shrink-0 ${icon}`} />{x}</li>)}</ul>
              </div>
            ))}
          </div>
        </div></section>
      )}
      {s.weeks && (
        <section className="wrap py-16 lg:py-24">
          <h2 className="title-section max-w-3xl">{s.weeks.title}</h2>
          <ol className="mt-10 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
            {s.weeks.items.map(([title, text]) => <li key={title} className="border-t-2 border-night pb-9 pt-5"><h3 className="text-[23px] font-bold tracking-tight">{title}</h3><p className="mt-2 text-[17px] leading-relaxed text-steel">{text}</p></li>)}
          </ol>
        </section>
      )}
      {s.delivered && (
        <section className="bg-fog"><div className={`wrap py-16 lg:py-24 ${two}`}>
          <h2 className="title-section">{s.delivered.title}</h2>
          <ul className="space-y-4">{s.delivered.items.map((x) => <li key={x} className="flex gap-4 text-[18px] leading-relaxed"><Check aria-hidden size={22} strokeWidth={2.4} className="mt-1 shrink-0 text-ember" />{x}</li>)}</ul>
        </div></section>
      )}
      {s.example && (
        <section className="wrap py-16 lg:py-24">
          <div className="rounded-3xl bg-night p-7 text-mist sm:p-10 lg:p-14">
            <p className="inline-block rounded-md bg-flame px-3 py-1 text-[14px] font-semibold text-night">{t.example}</p>
            <h2 className="title-section mt-5">{s.example.title}</h2>
            <p className="mt-4 max-w-2xl text-[18px] leading-relaxed text-haze">{s.example.text}</p>
            <dl className="mt-9 grid gap-x-10 gap-y-7 lg:grid-cols-3">{s.example.items.map(([title, text]) => <div key={title} className="border-t border-night-line pt-5"><dt className="font-display text-[21px] font-bold tracking-tight">{title}</dt><dd className="mt-1.5 text-[17px] leading-relaxed text-haze">{text}</dd></div>)}</dl>
          </div>
        </section>
      )}
      {s.more && (
        <section className="wrap py-16 lg:py-24"><div className={two}>
          <h2 className="title-section">{s.more.title}</h2>
          <div className="max-w-2xl space-y-5 text-[17px] leading-[1.75] text-steel"><Blocks text={s.more.items.join('\n\n')} lang={lang} /></div>
        </div></section>
      )}
    </>
  );
}

/** Prix de départ, repris de la page Tarifs : un seul endroit à modifier. `only` : une seule monnaie, pour les pages pays. */
function Prices({ keys, d, lang, only }: { keys: PriceKey[]; d: Dict; lang: Lang; only?: 'xof' }) {
  const p = d.pages.pricing;
  return (
    <section className="bg-white"><div className="wrap py-16 lg:py-24">
      <h2 className="title-section">{d.pages.story.prices}</h2>
      <p className="mt-4 text-[17px] text-steel">{d.pages.story.pricesText}</p>
      <ul className="mt-9 border-b border-line">
        {keys.map((k) => {
          const [name, text, xof, eur] = p.items[k];
          return (
            <li key={k} className="grid gap-x-10 gap-y-2 border-t border-line py-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div><h3 className="text-[21px] font-bold tracking-tight">{name}</h3><p className="mt-1 text-[16.5px] text-steel">{text}</p></div>
              <p className="sm:text-right"><span className="block text-[15px] text-steel">{p.from}</span><span className="block font-display text-[24px] font-bold tabular-nums tracking-tight">{fcfa(Number(xof), lang)}{!only && ` / ${euros(Number(eur), lang)}`}</span></p>
            </li>
          );
        })}
      </ul>
      <Link href={lp(lang, '/tarifs')} className="mt-6 inline-flex min-h-11 items-center gap-2 font-semibold text-ember">{d.cta.pricing} <ArrowRight size={17} /></Link>
    </div></section>
  );
}

/** Page et chemin de chaque récit, prix affichés et bouton principal. `hidden` : ouverte par son adresse seulement, absente des menus, du plan du site et de Google. */
export const STORIES = {
  plateformes: { path: '/solutions/plateformes', prices: ['site', 'shop', 'custom'] },
  application: { path: '/solutions/application-mobile', prices: ['custom'] },
  commerce: { path: '/solutions/commerce', prices: ['sprint', 'pack', 'shop'] },
  ecoles: { path: '/solutions/ecoles', prices: ['sprint', 'pack', 'shop'] },
  cabinets: { path: '/solutions/cabinets', prices: ['sprint', 'pack', 'site'] },
  facture: { path: '/facture-electronique', prices: [], invoice: true },
  factureGabon: { path: '/facture-electronique-gabon', prices: [], invoice: true, hidden: true },
  factureBenin: { path: '/facture-normalisee-benin', prices: [], invoice: true, hidden: true },
  gabon: { path: '/gabon', prices: ['sprint', 'site', 'shop', 'pack'], only: 'xof', hidden: true },
  benin: { path: '/benin', prices: ['sprint', 'site', 'shop', 'pack'], only: 'xof', hidden: true },
} satisfies Partial<Record<StoryKey, { path: string; prices: PriceKey[]; invoice?: boolean; only?: 'xof'; hidden?: true }>>;
export type StoryPageKey = keyof typeof STORIES;

export const storyMeta = async (lang: Lang, d: Dict, key: StoryPageKey) => ({ ...(await pageMeta(lang, STORIES[key].path, d.pages.stories[key].meta.title, d.pages.stories[key].meta.text)), ...('hidden' in STORIES[key] ? { robots: { index: false } } : {}) });

export function StoryPage({ lang, d, id }: { lang: Lang; d: Dict; id: StoryPageKey }) {
  const s: Story = d.pages.stories[id];
  const page: { path: string; prices: PriceKey[]; invoice?: boolean; only?: 'xof' } = STORIES[id];
  const t = d.pages.story;
  return (
    <>
      <PageHead title={s.title} text={s.text} back={page.path.startsWith('/solutions/') ? { href: lp(lang, '/solutions'), label: d.nav.groups.solutions.title } : undefined} photo={photo(page.path)}>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {page.invoice
            ? <ButtonLink href={lp(lang, '/rendez-vous?sujet=facture')}>{d.cta.invoice} <ArrowRight size={17} className="shrink-0" /></ButtonLink>
            : <><ButtonLink href={lp(lang, '/rendez-vous')}>{d.cta.book} <ArrowRight size={17} /></ButtonLink><ButtonLink href={lp(lang, '/diagnostic')} variant="outlineInverse">{d.cta.quick}</ButtonLink></>}
        </div>
      </PageHead>
      <StorySections s={s} t={t} lang={lang} />
      {page.invoice && (
        <section className="bg-white"><div className="wrap space-y-3 py-12 text-[16px] leading-relaxed">
          {t.invoiceStatus && <p><span className="font-semibold">{t.status}{lang === 'fr' ? '\u00a0' : ''}:</span> {t.invoiceStatus}</p>}
          <p className="text-steel">{t.legal}</p>
        </div></section>
      )}
      {page.prices.length > 0 && <Prices keys={page.prices} d={d} lang={lang} only={page.only} />}
      {s.audit && (
        <section className="bg-flame"><div className="wrap py-16 lg:py-24">
          <h2 className="title-section max-w-3xl">{s.audit.title}</h2>
          <p className="mt-5 max-w-xl text-[18px] font-medium leading-relaxed">{s.audit.text}</p>
          <ButtonLink href={lp(lang, '/contact?sujet=audit')} variant="dark" className="mt-8">{s.audit.cta} <ArrowRight size={17} /></ButtonLink>
        </div></section>
      )}
    </>
  );
}
