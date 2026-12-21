import { DeepOrderForm } from '@/components/site/deep-order';
import { Empty, PageHead } from '@/components/site/page-parts';
import { ButtonLink } from '@/components/ui/button';
import { API_URL } from '@/lib/api';
import { fcfa, fill } from '@/lib/money';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { photo } from '@/lib/photos';

interface Offer { price: number | null; deduction: number; online: boolean }
/** null : API injoignable. */
async function getOffer(): Promise<Offer | null> {
  try {
    const res = await fetch(`${API_URL}/deep-diagnostic/offer`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(8000) });
    return res.ok ? ((await res.json()) as Offer) : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/diagnostic-approfondi', d.pages.deep.meta, d.pages.deep.text);
}

export default async function Page({ params }: LangProps) {
  const { lang, d, L } = await pageContext(params);
  const t = d.pages.deep;
  const offer = await getOffer();
  return (
    <>
      <PageHead title={t.title} text={t.text} photo={photo('/diagnostic-approfondi')} />
      <div className="wrap min-h-[34rem] py-14 lg:py-20">
        {!offer ? <Empty>{d.pages.unavailable}</Empty> : !offer.price ? (
          <div><Empty>{t.unavailable}</Empty><ButtonLink href={L('/diagnostic')} className="mt-8">{t.free}</ButtonLink></div>
        ) : (
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-20">
            <div className="max-w-2xl">
              <h2 className="title-section">{t.formTitle}</h2>
              <p className="mb-9 mt-3 text-[17px] leading-relaxed text-steel">{t.formText}</p>
              <DeepOrderForm t={t} f={d.pages.form} q={d.pages.quote} />
            </div>
            <aside className="self-start rounded-2xl bg-fog p-7">
              <p className="text-[16px] text-steel">{t.price}</p>
              <p className="mt-1 font-display text-[40px] font-bold leading-none tracking-[-0.03em] tabular-nums">{fcfa(offer.price, lang)}</p>
              {offer.deduction > 0 && <p className="mt-4 text-[16px] leading-relaxed">{fill(t.deduction, fcfa(offer.deduction, lang))}</p>}
              <p className="mt-4 text-[14.5px] leading-relaxed text-steel">{d.pages.quote.onlineNote}</p>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
