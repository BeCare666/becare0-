import { Check } from 'lucide-react';
import Image from 'next/image';
import { Markdown } from '@/components/site/markdown';
import { CardGrid, PageHead } from '@/components/site/page-parts';
import { ProgramFacts } from '@/components/site/program-card';
import { ProgramForm } from '@/components/site/program-form';
import { buttonClass, ButtonLink } from '@/components/ui/button';
import { getItem, getList, type Program } from '@/lib/content';
import { pageContext, pageMeta, type SlugProps } from '@/lib/page';
import { photo } from '@/lib/photos';
import { SITE_URL } from '@/lib/seo';

export const generateStaticParams = () => [];

export async function generateMetadata({ params }: SlugProps) {
  const { lang } = await pageContext(params);
  const { slug } = await params;
  const p = await getItem<Program>(lang, 'programs', slug);
  return pageMeta(lang, `/programmes/${slug}`, p.title, p.excerpt, p.coverUrl);
}

const lines = (text: string) => text.split('\n').map((l) => l.replace(/^\s*-\s*/, '').trim()).filter(Boolean);

function List({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h2 className="text-[26px] font-bold leading-tight tracking-tight">{title}</h2>
      <ul className="mt-6 divide-y divide-line border-y border-line">{items.map((x, i) => <li key={i} className="flex gap-3.5 py-3.5 text-[17px] leading-relaxed"><Check size={19} aria-hidden className="mt-1 shrink-0 text-ember" />{x}</li>)}</ul>
    </div>
  );
}

export default async function Page({ params }: SlugProps) {
  const { lang, d, L } = await pageContext(params);
  const { slug } = await params;
  const t = d.pages.programs;
  const [p, all] = await Promise.all([getItem<Program>(lang, 'programs', slug), getList<Program>(lang, 'programs')]);
  const rest = all?.filter((x) => x.slug !== slug && x.status !== 'closed').slice(0, 3).map((x) => ({ ...x, duration: t.status[x.status] })) ?? [];
  const images = [p.image2Url, p.image3Url].filter((u): u is string => !!u);
  const link = `${SITE_URL}${L(`/programmes/${slug}`)}`;
  const share = [['WhatsApp', `https://wa.me/?text=${encodeURIComponent(`${t.shareText} ${link}`)}`], ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`], ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`]];
  return (
    <>
      <PageHead title={p.title} text={p.excerpt} back={{ href: L('/programmes'), label: t.title }} photo={photo(`/programmes/${slug}`, p.coverUrl)} />
      <div className="wrap grid gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16 lg:py-24">
        <div className="order-2 min-w-0 space-y-14 lg:order-1">
          <div className="grid gap-12 md:grid-cols-2 md:gap-10"><List title={t.included} items={lines(p.included)} /><List title={t.commitments} items={lines(p.commitments)} /></div>
          {images.length > 0 && <div className={images.length > 1 ? 'grid gap-5 sm:grid-cols-2' : ''}>{images.map((u) => <div key={u} className="relative aspect-[4/3] overflow-hidden rounded-md bg-fog"><Image src={u} alt="" fill sizes="(min-width: 1024px) 420px, 100vw" className="object-cover" /></div>)}</div>}
          <Markdown text={p.body ?? ''} lang={lang} split />
        </div>
        <div className="order-1 space-y-4 self-start lg:sticky lg:top-28 lg:order-2">
          <ProgramFacts p={p} t={t} lang={lang} />
          {p.status === 'open' && <a href="#participer" className={buttonClass('primary', 'w-full')}>{t.join}</a>}
          <div className="pt-2"><p className="text-[15px] font-semibold">{t.share}</p><ul className="mt-1 flex flex-wrap gap-x-5">{share.map(([name, href]) => <li key={name}><a href={href} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center text-[15.5px] font-semibold text-ember underline underline-offset-4">{name}</a></li>)}</ul></div>
        </div>
      </div>
      <section id="participer" className="scroll-mt-20 bg-white"><div className="wrap grid gap-10 py-16 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20 lg:py-24">
        <div><h2 className="title-section">{t.join}</h2>{p.status === 'open' && <p className="mt-5 text-[17px] leading-relaxed text-steel">{t.joinText}</p>}</div>
        {p.status === 'open' ? <ProgramForm slug={slug} t={t} f={d.pages.form} />
          : <div><p className="max-w-xl text-[18px] leading-relaxed">{t.notOpen[p.status]}</p><ButtonLink href={L('/contact')} className="mt-7">{t.write}</ButtonLink></div>}
      </div></section>
      {rest.length > 0 && <section className="wrap py-16 lg:py-24"><h2 className="title-section mb-10">{t.others}</h2><CardGrid items={rest} base="/programmes" lang={lang} more={d.offers.more} heading="h3" /></section>}
    </>
  );
}
