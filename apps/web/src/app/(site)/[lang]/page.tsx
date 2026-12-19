import { ArrowRight, BarChart3, CalendarCheck, Cog, MessagesSquare, PackageCheck, ReceiptText, Send } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Fragment } from 'react';
import { BeforeAfter } from '@/components/home/before-after';
import { Flow } from '@/components/home/flow';
import { Platform } from '@/components/home/platform';
import { Screens } from '@/components/home/screens';
import { KeyFigures } from '@/components/site/key-figures';
import { FaqList } from '@/components/site/faq-list';
import { CardGrid } from '@/components/site/page-parts';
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
            {d.method.steps.map((title, i) => (
              <li key={title} className="relative pb-9 pl-14 last:pb-0 lg:pb-0 lg:pl-0 lg:pr-7">
                {i < d.method.steps.length - 1 && <span aria-hidden className="absolute bottom-0 left-[19px] top-0 w-0.5 bg-night lg:bottom-auto lg:left-0 lg:top-[19px] lg:h-0.5 lg:w-full" />}
                <span className={`absolute left-0 top-0 grid h-10 w-10 place-items-center rounded-full font-display text-[17px] font-bold lg:relative ${i === d.method.steps.length - 1 ? 'bg-flame' : 'bg-night text-mist'}`}>{i + 1}</span>
                <h3 className="pt-1.5 text-[22px] font-bold tracking-tight lg:mt-5 lg:pt-0">{title}</h3>
              </li>
            ))}
          </ol>
        </div>
      </section>
    ),
    cases: !!cases?.length && (
        <section className="wrap py-20 lg:py-28">
          <h2 className="title-section mb-12">{d.pages.work.title}</h2>
          <CardGrid items={cases.slice(0, 3)} base="/realisations" lang={lang} more={d.offers.more} heading="h3" />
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
        <FaqList items={faq.slice(0, 5)} />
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
              <div className="mt-6 flex flex-col gap-3 sm:flex-row lg:flex-col">
                <ButtonLink href={L('/rendez-vous')}>{d.cta.book} <ArrowRight size={17} /></ButtonLink>
                <ButtonLink href={L('/diagnostic')} variant="outlineInverse">{d.cta.diagnostic}</ButtonLink>
              </div>
            </div>
          </div>
          <div className="mt-12 grid items-center gap-10 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:gap-8">
            <div className="min-w-0"><Screens scene="espace" lang={lang} alt={d.platform.items[2].join('. ')} pause={d.platform.pause} play={d.platform.play} eager /><p className="mt-3 text-[14.5px] text-haze">{d.platform.note}</p></div>
            <Flow t={d.flow} />
          </div>
        </div>
      </section>
      {arrange(HOME_BLOCKS, site.layouts.home).filter((b) => b.on).map((b) => <Fragment key={b.key}>{blocks[b.key]}</Fragment>)}
    </>
  );
}
