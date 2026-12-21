import Image from 'next/image';
import { ContactForm } from '@/components/site/contact-form';
import { Markdown } from '@/components/site/markdown';
import { CardGrid, PageHead } from '@/components/site/page-parts';
import { Facts } from '@/components/site/price';
import { buttonClass } from '@/components/ui/button';
import { getItem, getList } from '@/lib/content';
import { pageContext, pageMeta, type SlugProps } from '@/lib/page';

export const generateStaticParams = () => [];

export async function generateMetadata({ params }: SlugProps) {
  const { lang } = await pageContext(params);
  const { slug } = await params;
  const c = await getItem(lang, 'trainings', slug);
  return pageMeta(lang, `/formations/${slug}`, c.title, c.excerpt, c.coverUrl);
}

export default async function Page({ params }: SlugProps) {
  const { lang, d, L } = await pageContext(params);
  const { slug } = await params;
  const t = d.pages.trainings;
  const [c, all] = await Promise.all([getItem(lang, 'trainings', slug), getList(lang, 'trainings')]);
  const rest = all?.filter((x) => x.slug !== slug).slice(0, 3) ?? [];
  return (
    <>
      <PageHead title={c.title} text={c.excerpt} back={{ href: L('/formations'), label: t.title }} />
      <div className="wrap grid gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16 lg:py-24">
        <div>
          {c.coverUrl && <div className="relative mb-10 aspect-[16/9] overflow-hidden rounded-2xl"><Image src={c.coverUrl} alt="" fill priority sizes="(min-width: 1024px) 840px, 100vw" className="object-cover" /></div>}
          <Markdown text={c.body} lang={lang} split />
        </div>
        <div className="space-y-4 self-start lg:sticky lg:top-28">
          <Facts t={d.pages.price} lang={lang} price={c.price} duration={c.duration} />
          <a href="#place" className={buttonClass('primary', 'w-full')}>{t.join}</a>
        </div>
      </div>
      <section id="place" className="bg-white"><div className="wrap grid gap-10 py-16 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20 lg:py-24">
        <div><h2 className="title-section">{t.join}</h2><p className="mt-5 text-[17px] leading-relaxed text-steel">{t.joinText}</p></div>
        <ContactForm topics={d.pages.topics} t={d.pages.contact} f={d.pages.form} subjects={[c.title]} />
      </div></section>
      {rest.length > 0 && <section className="wrap py-16 lg:py-24"><h2 className="title-section mb-10">{t.others}</h2><CardGrid items={rest} base="/formations" lang={lang} more={d.offers.more} heading="h3" /></section>}
    </>
  );
}
