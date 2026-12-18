import Image from 'next/image';
import { Markdown } from '@/components/site/markdown';
import { ContactAside, PageHead } from '@/components/site/page-parts';
import { ButtonLink } from '@/components/ui/button';
import { getItem } from '@/lib/content';
import { pageContext, pageMeta, type SlugProps } from '@/lib/page';

export const generateStaticParams = () => [];

export async function generateMetadata({ params }: SlugProps) {
  const { lang } = await pageContext(params);
  const { slug } = await params;
  const c = await getItem(lang, 'cases', slug);
  return pageMeta(lang, `/realisations/${slug}`, c.title, c.excerpt, c.coverUrl);
}

export default async function Page({ params }: SlugProps) {
  const { lang, d, L } = await pageContext(params);
  const { slug } = await params;
  const c = await getItem(lang, 'cases', slug);
  return (
    <>
      <PageHead title={c.title} text={c.excerpt} back={{ href: L('/realisations'), label: d.pages.work.title }} meta={`${d.pages.work.client}${lang === 'fr' ? '\u00a0' : ''}: ${c.client}`} />
      <div className="wrap grid gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16 lg:py-24">
        <div>
          {c.coverUrl && <div className="relative mb-10 aspect-[16/9] overflow-hidden rounded-2xl"><Image src={c.coverUrl} alt="" fill priority sizes="(min-width: 1024px) 840px, 100vw" className="object-cover" /></div>}
          <Markdown text={c.body} lang={lang} split />
          {c.url?.startsWith('https://') && <ButtonLink href={c.url} variant="outline" className="mt-9">{d.pages.work.visit}</ButtonLink>}
        </div>
        <div className="self-start lg:sticky lg:top-28"><ContactAside d={d} lang={lang} /></div>
      </div>
    </>
  );
}
