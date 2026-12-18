import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Fragment } from 'react';
import { BeforeAfter } from '@/components/home/before-after';
import { Flow } from '@/components/home/flow';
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
    automation: (
      <section className="bg-night text-mist">
        <div className="wrap py-20 lg:py-28">
          <h2 className="title-section">{d.automation.title}</h2>
          <p className="mt-5 max-w-2xl text-[18px] leading-relaxed text-haze">{d.automation.text}</p>
          <dl className="mt-12 grid gap-x-14 border-b border-night-line md:grid-cols-2 lg:mt-16">
            {d.automation.items.map(([team, text]) => (
              <div key={team} className="rise grid content-start gap-x-8 gap-y-2 border-t border-night-line py-7 lg:grid-cols-[11rem_minmax(0,1fr)]">
                <dt className="font-display text-[22px] font-bold leading-snug tracking-tight">{team}</dt><dd className="text-[17px] leading-relaxed text-haze">{text}</dd>
              </div>
            ))}
          </dl>
          <ButtonLink href={solution('automatisation-ia')} className="mt-10">{d.automation.more} <ArrowRight size={17} /></ButtonLink>
        </div>
      </section>
    ),
    offers: !!offers?.length && (
      <section className="bg-white">
        <div className="wrap py-20 lg:py-28">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <h2 className="title-section max-w-2xl">{d.offers.title}</h2>
            <p className="max-w-sm text-[17px] leading-relaxed text-steel">{d.offers.text}</p>
          </div>
          <ul className="mt-14 border-b border-line">
            {offers?.map((s) => (
              <li key={s.id} className="rise border-t border-line">
                <Link href={L(`/solutions/${s.slug}`)} className="group -mx-5 grid gap-x-10 gap-y-4 px-5 py-9 transition-colors hover:bg-night hover:text-mist sm:-mx-8 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_auto] lg:items-center">
                  <h3 className="text-[30px] font-bold leading-tight tracking-[-0.03em] lg:text-[38px]">{s.title}</h3>
                  <div>
                    <p className="text-[17px] leading-relaxed text-steel transition-colors group-hover:text-haze">{s.excerpt}</p>
                    {s.tags && <ul className="mt-4 flex flex-wrap gap-2">{s.tags.split(',').map((t) => t.trim()).filter(Boolean).map((t) => <li key={t} className="rounded-md bg-fog px-2.5 py-1 text-[13.5px] font-medium transition-colors group-hover:bg-night-2">{t}</li>)}</ul>}
                  </div>
                  <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-ember transition-colors group-hover:text-flame-2">{d.offers.more} <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" /></span>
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
          <p className="mt-5 text-[17px] text-steel">{d.method.text}</p>
          <ol className="mt-14 grid lg:grid-cols-5">
            {d.method.steps.map(([title, text], i) => (
              <li key={title} className="relative pb-9 pl-14 last:pb-0 lg:pb-0 lg:pl-0 lg:pr-7">
                {i < d.method.steps.length - 1 && <span aria-hidden className="absolute bottom-0 left-[19px] top-0 w-0.5 bg-night lg:bottom-auto lg:left-0 lg:top-[19px] lg:h-0.5 lg:w-full" />}
                <span className={`absolute left-0 top-0 grid h-10 w-10 place-items-center rounded-full font-display text-[17px] font-bold lg:relative ${i === d.method.steps.length - 1 ? 'bg-flame' : 'bg-night text-mist'}`}>{i + 1}</span>
                <h3 className="pt-1.5 text-[22px] font-bold tracking-tight lg:mt-5 lg:pt-0">{title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-steel">{text}</p>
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
      <section className="bg-night text-mist">
        <div className="wrap grid items-center gap-14 py-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20 lg:py-20">
          <div>
            <h1 className="title-hero">{d.hero.title}</h1>
            <p className="mt-7 max-w-xl text-[18px] leading-relaxed text-haze lg:text-[19px]">{d.hero.text}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={L('/rendez-vous')}>{d.cta.book} <ArrowRight size={17} /></ButtonLink>
              <ButtonLink href={L('/diagnostic')} variant="outlineInverse">{d.cta.diagnostic}</ButtonLink>
            </div>
          </div>
          <Flow t={d.flow} />
        </div>
      </section>
      {arrange(HOME_BLOCKS, site.layouts.home).filter((b) => b.on).map((b) => <Fragment key={b.key}>{blocks[b.key]}</Fragment>)}
    </>
  );
}
