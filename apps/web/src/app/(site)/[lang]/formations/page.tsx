import { CardGrid, Empty, PageHead } from '@/components/site/page-parts';
import { getList } from '@/lib/content';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { photo } from '@/lib/photos';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const items = await getList(lang, 'trainings');
  return { ...(await pageMeta(lang, '/formations', d.pages.trainings.title, d.pages.trainings.text)), ...(items?.length ? {} : { robots: { index: false } }) };
}

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const items = await getList(lang, 'trainings');
  return (
    <>
      <PageHead title={d.pages.trainings.title} text={d.pages.trainings.text} photo={photo('/formations')} />
      <section className="wrap py-16 lg:py-24">
        {items?.length ? <CardGrid items={items} base="/formations" lang={lang} more={d.offers.more} /> : <Empty>{items ? d.pages.trainings.empty : d.pages.unavailable}</Empty>}
      </section>
    </>
  );
}
