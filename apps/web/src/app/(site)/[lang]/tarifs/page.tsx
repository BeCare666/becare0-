import { ArrowRight } from 'lucide-react';
import { PageHead } from '@/components/site/page-parts';
import { Pricing } from '@/components/site/pricing';
import { ButtonLink } from '@/components/ui/button';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { photo } from '@/lib/photos';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/tarifs', d.pages.pricing.metaTitle, d.pages.pricing.metaText);
}

export default async function Page({ params }: LangProps) {
  const { d, L } = await pageContext(params);
  const t = d.pages.pricing;
  return (
    <>
      <PageHead title={t.title} text={t.text} photo={photo('/tarifs')} />
      <Pricing t={t} />
      <section className="wrap grid gap-x-16 gap-y-8 py-16 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:py-24">
        <h2 className="title-section">{t.termsTitle}</h2>
        <div>
          <ul className="border-b border-line">{t.terms.map((x) => <li key={x} className="border-t border-line py-5 text-[18px] leading-relaxed">{x}</li>)}</ul>
          <ButtonLink href={L('/rendez-vous')} className="mt-8">{d.cta.book} <ArrowRight size={17} /></ButtonLink>
        </div>
      </section>
    </>
  );
}
