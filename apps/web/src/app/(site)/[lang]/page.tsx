import { ArrowRight, BarChart3, Briefcase, CalendarCheck, Cog, GraduationCap, MessagesSquare, PackageCheck, ReceiptText, Send, ShoppingBag } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Fragment } from 'react';
import { BeforeAfter } from '@/components/home/before-after';
import { Core } from '@/components/home/core';
import { Flow } from '@/components/home/flow';
import { Platform } from '@/components/home/platform';
import { KeyFigures } from '@/components/site/key-figures';
import { FaqList } from '@/components/site/faq-list';
import { WorkGrid } from '@/components/site/work';
import { ButtonLink } from '@/components/ui/button';
import { getDict } from '@/i18n';
import { isLang, lp } from '@/i18n/config';
import { getList, type Figure, type Question, type Quote } from '@/lib/content';
import { arrange, HOME_BLOCKS } from '@/lib/layout';
import { getSiteData } from '@/lib/site-data';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? { alternates: { canonical: lp(lang, '/'), languages: { fr: '/', en: '/en', 'x-default': '/' } } } : {};
}

/** Problème n° i → offre qui y répond (même ordre que problems.items dans le dictionnaire). */
const PROBLEM_LINKS = ['automatisation-ia', 'digitalisation', 'automatisation-ia', 'formation-suivi', 'automatisation-ia', 'diagnostic-digital'] as const;

/** Même ordre que automation.items dans le dictionnaire. */
const TEAM_ICONS = [Send, MessagesSquare, ReceiptText, PackageCheck, CalendarCheck, BarChart3];
/** Photos d'illustration libres de droits : voir PHOTOS.md. */
const BUILD: [href: string, photo: string][] = [['/solutions/plateformes', 'code'], ['/solutions/plateformes', 'telephone'], ['/solutions/plateformes', 'tableau-de-bord'], ['/solutions/automatisation-ia', 'clavier']];
/** Même ordre que trades.items dans le dictionnaire. */
const TRADES = [['/solutions/commerce', ShoppingBag], ['/solutions/ecoles', GraduationCap], ['/solutions/cabinets', Briefcase]] as const;
const PHOTOS: Record<string, string> = { 'automatisation-ia': 'serveurs', digitalisation: 'tableau-de-bord', 'presence-en-ligne': 'code', 'formation-suivi': 'clavier', 'diagnostic-digital': 'dirigeant' };

export default async function HomePage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = await getDict(lang);
  const [site, offers, faq, figures, cases, quotes] = await Promise.all([
    getSiteData(lang), getList(lang, 'solutions'), getList<Question>(lang, 'faq'), getList<Figure>(lang, 'figures'), getList(lang, 'cases'), getList<Quote>(lang, 'testimonials'),
  ]);
  const L = (p: string) => lp(lang, p);
  /** Solution retirée du site : le lien mène à la liste plutôt qu'à une page introuvable. */
  const solution = (slug: string) => L(site.menu.solutions.some((s) => s.slug === slug) ? `/solutions/${slug}` : '/solutions');

  /** Ordre et affichage : Admin › Pages. Un bloc sans contenu publié ne s'affiche pas. */
  const blocks: Record<(typeof HOME_BLOCKS)[number], React.ReactNode> = {
    figures: (
      <KeyFigures items={figures} title={d.pages.figures} />
    ),
    invoice: (
      <section className="bg-white"><div className="wrap grid gap-x-16 gap-y-7 py-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center lg:py-24">
        <h2 className="title-section">{d.invoice.title}</h2>
        <div>
          <p className="text-[18px] leading-relaxed text-steel">{d.invoice.text}</p>
          <ButtonLink href={L('/rendez-vous?sujet=facture')} className="mt-6">{d.cta.invoice} <ArrowRight size={17} className="shrink-0" /></ButtonLink>
          <p className="mt-4 flex flex-wrap gap-x-7">{([['/facture-electronique-gabon', d.invoice.gabon], ['/facture-normalisee-benin', d.invoice.benin]] as const).map(([to, label]) => <Link key={to} href={L(to)} className="inline-flex min-h-11 items-center gap-2 font-semibold text-ember">{label} <ArrowRight size={16} /></Link>)}</p>
          <p className="mt-2 text-[14.5px] text-steel">{d.invoice.legal}</p>
        </div>
      </div></section>
    ),
    build: (
      <section className="wrap py-20 lg:py-28">
        <h2 className="title-section">{d.build.title}</h2>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2">
          {d.build.items.map(([title, text], i) => (
            <li key={title} className="rise">
              <Link href={L(BUILD[i][0])} className="group relative flex min-h-72 items-end overflow-hidden rounded-2xl bg-night text-mist lg:min-h-88">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/photos/${BUILD[i][1]}.webp`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
                <span aria-hidden className="absolute inset-0 bg-linear-to-t from-night via-night/75 to-night/10" />
                <span className="relative flex w-full items-end justify-between gap-4 p-6 lg:p-8"><span><span className="block max-w-md font-display text-[25px] font-bold leading-tight tracking-[-0.03em] lg:text-[30px]">{title}</span><span className="mt-2 block max-w-md text-[17px] leading-snug">{text}</span></span><ArrowRight size={22} className="mb-1 shrink-0 text-flame-2 transition-transform group-hover:translate-x-1" /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    ),
    trades: (
      <section className="bg-white"><div className="wrap py-20 lg:py-28">
        <h2 className="title-section">{d.trades.title}</h2>
        <ul className="mt-12 border-b border-line">
          {d.trades.items.map(([title, text], i) => {
            const [to, Icon] = TRADES[i];
            return (
              <li key={title} className="border-t border-line">
                <Link href={L(to)} className="group grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 py-7 lg:grid-cols-[3rem_minmax(0,5fr)_minmax(0,6fr)_auto] lg:gap-x-8">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-night text-mist transition-colors group-hover:bg-flame group-hover:text-night"><Icon aria-hidden size={22} strokeWidth={1.8} /></span>
                  <span className="font-display text-[24px] font-bold leading-tight tracking-[-0.03em] lg:text-[31px]">{title}</span>
                  <span className="col-start-2 row-start-2 text-[17px] leading-relaxed text-steel lg:col-start-auto lg:row-start-auto">{text}</span>
                  <ArrowRight size={20} className="text-ember transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div></section>
    ),
    commitments: (
      <section className="bg-night text-mist"><div className="wrap py-16 lg:py-20">
        <h2 className="sr-only">{d.commitments.title}</h2>
        <ul className="grid gap-x-12 gap-y-7 lg:grid-cols-3">{d.commitments.items.map((x) => <li key={x} className="border-l-4 border-flame pl-6 font-display text-[27px] font-bold leading-tight tracking-[-0.03em] lg:text-[33px]">{x}</li>)}</ul>
      </div></section>
    ),
    training: (
      <section className="wrap py-16 lg:py-24">
        <Link href={L('/solutions/formation-suivi')} className="group grid gap-x-16 gap-y-5 rounded-3xl bg-white p-7 sm:p-10 lg:grid-cols-2 lg:items-end lg:p-14">
          <h2 className="title-section">{d.training.title}</h2>
          <span><span className="block text-[18px] leading-relaxed text-steel">{d.training.text}</span><span className="mt-5 inline-flex items-center gap-2 font-semibold text-ember">{d.training.more} <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></span></span>
        </Link>
      </section>
    ),
    problems: (
      <section className="wrap py-20 lg:py-28">
        <h2 className="title-section">{d.problems.title}</h2>
        <p className="mt-5 text-[17px] text-steel">{d.problems.text}</p>
        <ul className="mt-12 grid gap-x-14 md:grid-cols-2">
          {d.problems.items.map(([text, answer], i) => (
            <li key={text} className="rise border-t border-line">
              <Link href={solution(PROBLEM_LINKS[i])} className="group flex h-full flex-col justify-between gap-4 py-7">
                <span className="font-display text-[23px] font-semibold leading-snug tracking-tight lg:text-[26px]">{text}</span>
                <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-ember">{answer} <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    ),
    platform: (
      <section className="bg-night text-mist"><div className="wrap py-20 lg:py-28"><Platform t={d.platform} lang={lang} /></div></section>
    ),
    automation: (
      <section className="wrap py-20 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="title-section max-w-2xl">{d.automation.title}</h2>
          <Link href={solution('automatisation-ia')} className="group inline-flex min-h-11 items-center gap-2 text-[16px] font-semibold text-ember">{d.automation.more} <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></Link>
        </div>
        <ul className="mt-12 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
          {d.automation.items.map(([team, text], i) => {
            const Icon = TEAM_ICONS[i] ?? Cog;
            return (
              <li key={team} className="rise flex min-h-44 flex-col justify-between rounded-2xl bg-white p-5 lg:min-h-56 lg:p-7">
                <Icon aria-hidden size={34} strokeWidth={1.6} className="text-ember" />
                <div><h3 className="text-[18px] font-bold leading-tight tracking-tight lg:text-[24px]">{team}</h3><p className="mt-1 text-[15px] leading-snug text-steel lg:text-[17px]">{text}</p></div>
              </li>
            );
          })}
        </ul>
      </section>
    ),
    offers: !!offers?.length && (
      <section className="bg-white">
        <div className="wrap py-20 lg:py-28">
          <h2 className="title-section max-w-2xl">{d.offers.title}</h2>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {[...offers.map((s) => ({ key: s.id, href: L(`/solutions/${s.slug}`), title: s.title, photo: PHOTOS[s.slug] })), { key: 'all', href: L('/solutions'), title: d.cta.all, photo: 'telephone' }].map((s, i) => (
              <li key={s.key} className={i < 2 ? 'rise lg:col-span-3' : 'rise lg:col-span-2'}>
                <Link href={s.href} className="group relative flex aspect-[4/3] items-end overflow-hidden rounded-2xl bg-night text-mist lg:aspect-auto lg:h-80">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {s.photo && <img src={`/photos/${s.photo}.webp`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />}
                  <span aria-hidden className="absolute inset-0 bg-linear-to-t from-night via-night/55 to-night/10" />
                  <span className="relative flex w-full items-end justify-between gap-4 p-6"><span className="font-display text-[25px] font-bold leading-tight tracking-[-0.03em] lg:text-[28px]">{s.title}</span><ArrowRight size={22} className="mb-1 shrink-0 text-flame-2 transition-transform group-hover:translate-x-1" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    ),
    before: (
      <section className="wrap py-20 lg:py-28"><BeforeAfter t={d.before} /></section>
    ),
    method: (
      <section className="bg-fog">
        <div className="wrap py-20 lg:py-28">
          <h2 className="title-section">{d.method.title}</h2>
          <ol className="mt-14 grid lg:grid-cols-5">
            {d.method.steps.map(([title, text, receive], i) => (
              <li key={title} className="relative pb-10 pl-14 last:pb-0 lg:flex lg:flex-col lg:pb-0 lg:pl-0 lg:pr-7">
                {i < d.method.steps.length - 1 && <span aria-hidden className="absolute bottom-0 left-[19px] top-0 w-0.5 bg-night lg:bottom-auto lg:left-0 lg:top-[19px] lg:h-0.5 lg:w-full" />}
                <span className={`absolute left-0 top-0 grid h-10 w-10 place-items-center rounded-full font-display text-[17px] font-bold lg:relative ${i === d.method.steps.length - 1 ? 'bg-flame' : 'bg-night text-mist'}`}>{i + 1}</span>
                <h3 className="pt-1.5 text-[22px] font-bold tracking-tight lg:mt-5 lg:pt-0">{title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-steel">{text}</p>
                <p className="mt-3 text-[16px] leading-snug lg:mt-auto lg:pt-4"><span className="block text-[14.5px] text-steel">{d.method.receive}</span><span className="font-semibold">{receive}</span></p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    ),
    cases: (
      <section className="wrap py-20 lg:py-28">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <h2 className="title-section">{d.pages.work.title}</h2>
          <Link href={L('/realisations')} className="group inline-flex min-h-11 items-center gap-2 text-[16px] font-semibold text-ember">{d.pages.work.all} <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" /></Link>
        </div>
        <WorkGrid t={d.pages.work} lang={lang} cases={cases ?? []} />
      </section>
    ),
    testimonials: !!quotes?.length && (
        <section className="bg-white"><div className="wrap py-20 lg:py-28">
          <h2 className="title-section mb-12">{d.pages.testimonials}</h2>
          <ul className="grid gap-10 md:grid-cols-2">
            {quotes.slice(0, 4).map((q) => (
              <li key={q.id}><figure className="border-l-4 border-flame pl-6">
                <blockquote className="text-[20px] leading-relaxed">{q.quote}</blockquote>
                <figcaption className="mt-4 text-[16px]"><span className="font-semibold">{q.author}</span>{q.role && <span className="block text-steel">{q.role}</span>}</figcaption>
              </figure></li>
            ))}
          </ul>
        </div></section>
      ),
    diagnostic: (
      <section className="bg-flame">
        <div className="wrap grid items-center gap-12 py-20 lg:grid-cols-2 lg:gap-20 lg:py-28">
          <div>
            <h2 className="title-section">{d.diagnostic.title}</h2>
            <p className="mt-5 max-w-lg text-[18px] font-medium leading-relaxed">{d.diagnostic.text}</p>
            <ButtonLink href={L('/diagnostic')} variant="dark" className="mt-9">{d.cta.diagnostic} <ArrowRight size={17} /></ButtonLink>
            <p className="mt-4 text-[15px] font-medium">{d.diagnostic.note}</p>
          </div>
          <div className="rounded-3xl bg-mist p-6 sm:p-9">
            <p className="text-[14px] text-steel">{d.diagnostic.sample}</p>
            <p className="mt-2 font-display text-[24px] font-bold leading-snug tracking-tight">{d.diagnostic.question}</p>
            <ul className="mt-6 space-y-2.5">
              {d.diagnostic.options.map((o) => (
                <li key={o} className="flex min-h-13 items-center gap-3.5 rounded-xl border border-line bg-white px-4 text-[16px]"><span aria-hidden className="h-4.5 w-4.5 shrink-0 rounded-full border-2 border-steel" />{o}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    ),
    faq: !!faq?.length && (
      <section className="wrap grid gap-10 py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 lg:py-28">
        <h2 className="title-section">{d.faq.title}</h2>
        <FaqList items={faq} />
      </section>
    ),
  };

  return (
    <>
      <section className="overflow-hidden bg-night text-mist">
        <div className="wrap py-12 lg:py-16">
          <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:gap-14">
            <h1 className="title-hero">{d.hero.title}</h1>
            <div>
              <p className="text-[18px] leading-relaxed text-haze">{d.hero.text}</p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <ButtonLink href={L('/solutions/plateformes')} className="w-full">{d.cta.needTool} <ArrowRight size={17} className="shrink-0" /></ButtonLink>
                <ButtonLink href={L('/solutions/automatisation-ia')} className="w-full">{d.cta.needAuto} <ArrowRight size={17} className="shrink-0" /></ButtonLink>
              </div>
              <Link href={L('/diagnostic')} className="mt-3 inline-flex min-h-11 items-center gap-2 text-[16px] font-semibold underline decoration-flame decoration-2 underline-offset-8 hover:text-flame-2">{d.cta.quick}</Link>
            </div>
          </div>
          <div className="mt-12 grid items-center gap-10 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:gap-8">
            <div className="min-w-0"><Core alt={d.hero.scene} pause={d.platform.pause} play={d.platform.play} /></div>
            <Flow t={d.flow} />
          </div>
        </div>
      </section>
      {arrange(HOME_BLOCKS, site.layouts.home).filter((b) => b.on).map((b) => <Fragment key={b.key}>{blocks[b.key]}</Fragment>)}
    </>
  );
}
