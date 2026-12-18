import { DeepOrderView } from '@/components/site/deep-order';
import { PageHead } from '@/components/site/page-parts';
import { pageContext } from '@/lib/page';

type Props = { params: Promise<{ lang: string; token: string }> };
/** Lien privé de suivi de commande : hors moteurs de recherche. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { d } = await pageContext(params);
  return { title: d.pages.deep.orderTitle, robots: { index: false, follow: false } };
}

export default async function Page({ params }: Props) {
  const { d } = await pageContext(params);
  const { token } = await params;
  return (
    <>
      <PageHead title={d.pages.deep.title} />
      <div className="wrap min-h-[28rem] py-12 lg:py-16"><DeepOrderView token={token} t={d.pages.deep} q={d.pages.quote} /></div>
    </>
  );
}
