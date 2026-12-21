import { Markdown } from '@/components/site/markdown';
import { CardGrid, ContactAside, PageHead } from '@/components/site/page-parts';
import { getItem, getList } from '@/lib/content';
import { pageContext, pageMeta, type SlugProps } from '@/lib/page';
import { photo } from '@/lib/photos';

export const generateStaticParams = () => [];

export async function generateMetadata({ params }: SlugProps) {
  const { lang } = await pageContext(params);
  const { slug } = await params;
  const a = await getItem(lang, 'articles', slug);
  return pageMeta(lang, `/ressources/articles/${slug}`, a.title, a.excerpt, a.coverUrl);
}

export default async function Page({ params }: SlugProps) {
  const { lang, d, L } = await pageContext(params);
  const { slug } = await params;
  const [a, all] = await Promise.all([getItem(lang, 'articles', slug), getList(lang, 'articles')]);
  const rest = all?.filter((x) => x.slug !== slug).slice(0, 3) ?? [];
  const date = a.publishedAt && new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'long', timeZone: 'Africa/Porto-Novo' }).format(new Date(a.publishedAt));
  return (
    <>
      <PageHead title={a.title} text={a.excerpt} back={{ href: L('/ressources'), label: d.pages.resources.title }} meta={date ? `${d.pages.resources.published} ${date}` : undefined} photo={photo(`/ressources/articles/${slug}`, a.coverUrl)} />
      <div className="wrap grid gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-20 lg:py-24">
        <article className="max-w-[42rem]">
          <Markdown text={a.body} lang={lang} />
        </article>
        <div className="self-start lg:sticky lg:top-28"><ContactAside d={d} lang={lang} /></div>
      </div>
      {rest.length > 0 && (
        <section className="bg-fog"><div className="wrap py-16 lg:py-24">
          <h2 className="title-section mb-10">{d.pages.resources.others}</h2>
          <CardGrid items={rest} base="/ressources/articles" lang={lang} more={d.pages.resources.read} heading="h3" />
        </div></section>
      )}
    </>
  );
}
