import { Booking } from '@/components/site/booking';
import { PageHead } from '@/components/site/page-parts';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { getSiteData } from '@/lib/site-data';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/rendez-vous', d.pages.booking.meta, d.pages.booking.text);
}

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const t = d.pages.booking;
  const { menu } = await getSiteData(lang);
  return (
    <>
      <PageHead title={t.title} text={t.text} />
      <div className="wrap min-h-[34rem] py-14 lg:py-20">
        <div className="max-w-2xl"><Booking t={t} f={d.pages.form} topics={[...menu.solutions.map((s) => s.title), d.pages.form.other]} /></div>
      </div>
    </>
  );
}
