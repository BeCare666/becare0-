import { Empty, PageHead, PhotoList } from '@/components/site/page-parts';
import { getList } from '@/lib/content';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { photo } from '@/lib/photos';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/secteurs', d.nav.groups.sectors.title, d.pages.sectors.text);
}

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const items = await getList(lang, 'sectors');
  return (
    <>
      <PageHead title={d.pages.sectors.title} text={d.pages.sectors.text} photo={photo('/secteurs')} />
      <section className="wrap py-16 lg:py-24">
        {items?.length ? <PhotoList items={items} base="/secteurs" lang={lang} /> : <Empty>{d.pages.unavailable}</Empty>}
      </section>
    </>
  );
}
