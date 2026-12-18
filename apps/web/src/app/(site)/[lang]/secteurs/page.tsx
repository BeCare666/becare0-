import { Empty, PageHead, RowList } from '@/components/site/page-parts';
import { getList } from '@/lib/content';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/secteurs', d.nav.groups.sectors.title, d.pages.sectors.text);
}

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const items = await getList(lang, 'sectors');
  return (
    <>
      <PageHead title={d.pages.sectors.title} text={d.pages.sectors.text} />
      <section className="wrap py-16 lg:py-24">
        {items?.length ? <RowList items={items} base="/secteurs" lang={lang} more={d.offers.more} /> : <Empty>{d.pages.unavailable}</Empty>}
      </section>
    </>
  );
}
