import { Booking } from '@/components/site/booking';
import { PageHead } from '@/components/site/page-parts';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { photo } from '@/lib/photos';
import { subjects } from '@/lib/nav';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/rendez-vous', d.pages.booking.meta, d.pages.booking.text);
}

export default async function Page({ params }: LangProps) {
  const { d } = await pageContext(params);
  const t = d.pages.booking;
  return (
    <>
      <PageHead title={t.title} text={t.text} photo={photo('/rendez-vous')} />
      <div className="wrap min-h-[34rem] py-14 lg:py-20">
        <div className="max-w-2xl"><Booking t={t} f={d.pages.form} topics={subjects(d)} preset={d.pages.topics} /></div>
      </div>
    </>
  );
}
