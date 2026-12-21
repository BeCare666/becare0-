import { Diagnostic } from '@/components/site/diagnostic';
import { Empty, PageHead } from '@/components/site/page-parts';
import { getQuestions } from '@/lib/content';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { photo } from '@/lib/photos';
import { getSiteData } from '@/lib/site-data';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/diagnostic', d.pages.diagnostic.meta, d.pages.diagnostic.text);
}

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const t = d.pages.diagnostic;
  const questions = await getQuestions(lang);
  const sectors = [...(await getSiteData(lang)).menu.sectors.map((s) => s.title), t.otherSector];
  return (
    <>
      <PageHead title={t.title} text={t.text} photo={photo('/diagnostic')} />
      <div id="diagnostic" className="wrap min-h-[34rem] py-14 lg:py-20">
        {questions ? <Diagnostic questions={questions} sectors={sectors} t={t} f={d.pages.form} deep={d.pages.deep} /> : <Empty>{d.pages.unavailable}</Empty>}
      </div>
    </>
  );
}
