import { CardGrid, Empty, PageHead } from '@/components/site/page-parts';
import { getList, type Program } from '@/lib/content';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { photo } from '@/lib/photos';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const items = await getList(lang, 'programs');
  return { ...(await pageMeta(lang, '/programmes', d.pages.programs.title, d.pages.programs.text)), ...(items?.length ? {} : { robots: { index: false } }) };
}

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const t = d.pages.programs;
  const items = await getList<Program>(lang, 'programs');
  // Les programmes en cours d'abord, les terminés à la fin.
  const sorted = items && [...items].sort((a, b) => Number(a.status === 'closed') - Number(b.status === 'closed')).map((p) => ({ ...p, duration: t.status[p.status] }));
  return (
    <>
      <PageHead title={t.title} text={t.text} photo={photo('/programmes')} />
      <section className="wrap py-16 lg:py-24">
        {sorted?.length ? <CardGrid items={sorted} base="/programmes" lang={lang} more={d.offers.more} /> : <Empty>{items ? t.empty : d.pages.unavailable}</Empty>}
      </section>
    </>
  );
}
