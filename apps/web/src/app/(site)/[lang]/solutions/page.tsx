import { PageHead, RowLinks } from '@/components/site/page-parts';
import { offerItems } from '@/lib/nav';
import { getSiteData } from '@/lib/site-data';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/solutions', d.nav.groups.solutions.title, d.pages.solutions.text);
}

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const { main, more } = offerItems(d, (await getSiteData(lang)).menu);
  return (
    <>
      <PageHead title={d.pages.solutions.title} text={d.pages.solutions.text} />
      <section className="wrap py-16 lg:py-24">
        <RowLinks items={[...main, ...more]} lang={lang} more={d.offers.more} />
      </section>
    </>
  );
}
