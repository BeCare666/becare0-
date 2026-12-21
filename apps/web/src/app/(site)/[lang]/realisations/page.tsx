import { CardGrid, PageHead } from '@/components/site/page-parts';
import { Study } from '@/components/site/work';
import { getList } from '@/lib/content';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { photo } from '@/lib/photos';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/realisations', d.pages.work.metaTitle, d.pages.work.text);
}

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const t = d.pages.work;
  const items = await getList(lang, 'cases');
  return (
    <>
      <PageHead title={t.title} text={t.text} photo={photo('/realisations')} />
      <div className="wrap space-y-20 py-16 lg:space-y-28 lg:py-24">
        <Study t={t} id="becare" item={t.own}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/plateforme/espace-${lang}-1.webp`} alt={d.platform.note} width={1680} height={1050} className="mt-8 h-auto w-full rounded-2xl border border-line" />
          <p className="mt-3 text-[14.5px] text-steel">{d.platform.note}</p>
        </Study>
        {items?.length ? <CardGrid items={items} base="/realisations" lang={lang} more={d.offers.more} /> : t.next.name && <Study t={t} item={t.next} />}
      </div>
    </>
  );
}
