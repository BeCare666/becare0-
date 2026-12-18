import { UnsubscribeView } from '@/components/site/unsubscribe-view';
import { pageContext } from '@/lib/page';

type Props = { params: Promise<{ lang: string; token: string }> };
/** Lien privé reçu dans un email de prospection : hors moteurs de recherche, lu dans le navigateur. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { d } = await pageContext(params);
  return { title: d.pages.unsubscribe.meta, robots: { index: false, follow: false } };
}

export default async function Page({ params }: Props) {
  const { d } = await pageContext(params);
  const { token } = await params;
  return <div className="wrap py-12 lg:py-20"><UnsubscribeView token={token} t={d.pages.unsubscribe} q={d.pages.quote} /></div>;
}
