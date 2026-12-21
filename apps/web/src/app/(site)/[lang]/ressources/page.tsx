import { CardGrid, Empty, PageHead } from '@/components/site/page-parts';
import { getList } from '@/lib/content';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { photo } from '@/lib/photos';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const items = await getList(lang, 'articles');
  return { ...(await pageMeta(lang, '/ressources', d.pages.resources.title, d.pages.resources.text)), ...(items?.length ? {} : { robots: { index: false } }) };
}

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const items = await getList(lang, 'articles');
  return (
    <>
      <PageHead title={d.pages.resources.title} text={d.pages.resources.text} photo={photo('/ressources')} />
      <section className="wrap py-16 lg:py-24">
        {items?.length ? <CardGrid items={items} base="/ressources/articles" lang={lang} more={d.pages.resources.read} /> : <Empty>{items ? d.pages.resources.empty : d.pages.unavailable}</Empty>}
      </section>
    </>
  );
}
