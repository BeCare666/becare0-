import { CardGrid, Empty, PageHead } from '@/components/site/page-parts';
import { getList } from '@/lib/content';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const items = await getList(lang, 'cases');
  return { ...(await pageMeta(lang, '/realisations', d.pages.work.title, d.pages.work.text)), ...(items?.length ? {} : { robots: { index: false } }) };
}

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const items = await getList(lang, 'cases');
  return (
    <>
      <PageHead title={d.pages.work.title} text={d.pages.work.text} />
      <section className="wrap py-16 lg:py-24">
        {items?.length ? <CardGrid items={items} base="/realisations" lang={lang} more={d.offers.more} /> : <Empty>{items ? d.pages.work.empty : d.pages.unavailable}</Empty>}
      </section>
    </>
  );
}
