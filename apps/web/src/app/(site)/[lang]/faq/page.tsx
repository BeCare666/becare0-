import Link from 'next/link';
import { FaqList } from '@/components/site/faq-list';
import { PageHead } from '@/components/site/page-parts';
import { getList, type Question } from '@/lib/content';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { photo } from '@/lib/photos';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/faq', d.pages.faq.title, d.nav.groups.company.items.faq[1]);
}

export default async function Page({ params }: LangProps) {
  const { lang, d, L } = await pageContext(params);
  const items = await getList<Question>(lang, 'faq');
  return (
    <>
      <PageHead title={d.pages.faq.title} photo={photo('/faq')} />
      <section className="wrap py-16 lg:py-24">
        <div className="max-w-4xl">{items?.length ? <FaqList items={items} /> : <p className="text-[18px] text-steel">{d.pages.unavailable}</p>}</div>
        <p className="mt-10 text-[17px] text-steel">{d.pages.faq.text} <Link href={L('/contact')} className="font-semibold text-ember underline underline-offset-4">{d.pages.contact.title}</Link></p>
      </section>
    </>
  );
}
