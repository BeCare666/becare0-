import { ReceiptView } from '@/components/site/receipt-view';
import { pageContext } from '@/lib/page';

type Props = { params: Promise<{ lang: string; token: string }> };
/** Lien privé : hors moteurs de recherche, lu dans le navigateur à chaque visite. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { d } = await pageContext(params);
  return { title: d.pages.receipt.meta, robots: { index: false, follow: false } };
}

export default async function Page({ params }: Props) {
  const { d } = await pageContext(params);
  const { token } = await params;
  return <div className="wrap py-12 lg:py-16"><ReceiptView token={token} t={d.pages.receipt} q={d.pages.quote} /></div>;
}
