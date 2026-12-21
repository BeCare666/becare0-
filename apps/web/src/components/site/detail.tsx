import type { Dict } from '@/i18n';
import { lp, type Lang } from '@/i18n/config';
import { getItem, getList } from '@/lib/content';
import { Markdown } from './markdown';
import { photo } from '@/lib/photos';
import { ContactAside, PageHead, PhotoList } from './page-parts';
import { Facts } from './price';

/** Fiche d'une solution ou d'un secteur : même gabarit, deux rubriques. */
export async function Detail({ lang, d, kind, slug, base, back, others, top, children }: { lang: Lang; d: Dict; kind: 'solutions' | 'sectors'; slug: string; base: string; back: string; others: string; top?: React.ReactNode; children?: React.ReactNode }) {
  const [item, all] = await Promise.all([getItem(lang, kind, slug), getList(lang, kind)]);
  const rest = all?.filter((x) => x.slug !== slug) ?? [];
  return (
    <>
      <PageHead title={item.title} text={item.excerpt} back={{ href: lp(lang, base), label: back }} photo={photo(`${base}/${slug}`, item.coverUrl)} />
      {top}
      <div className="wrap grid gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16 lg:py-24">
        <Markdown text={item.body} lang={lang} split />
        <div className="space-y-6 self-start lg:sticky lg:top-28">
          {!!item.price && <Facts t={d.pages.price} lang={lang} price={item.price} from />}
          <ContactAside d={d} lang={lang} />
        </div>
      </div>
      {children}
      {rest.length > 0 && (
        <section className="bg-white"><div className="wrap py-16 lg:py-24">
          <h2 className="title-section mb-10">{others}</h2>
          <PhotoList items={rest} base={base} lang={lang} heading="h3" />
        </div></section>
      )}
    </>
  );
}
