import { SpaceEntry } from '@/components/site/client-space';
import { pageContext } from '@/lib/page';

type Props = { params: Promise<{ lang: string; token: string }> };
/** Lien de connexion à usage unique, reçu par email. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { d } = await pageContext(params);
  return { title: d.pages.space.title, robots: { index: false, follow: false } };
}

export default async function Page({ params }: Props) {
  const { d } = await pageContext(params);
  const { token } = await params;
  return <div className="wrap py-12 lg:py-16"><SpaceEntry token={token} t={d.pages.space} /></div>;
}
