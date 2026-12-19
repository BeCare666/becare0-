import { SpaceHome } from '@/components/site/client-space';
import { pageContext } from '@/lib/page';

type Props = { params: Promise<{ lang: string }> };
/** Espace client : connexion, projets, devis et reçus. Hors moteurs de recherche. */

export async function generateMetadata({ params }: Props) {
  const { d } = await pageContext(params);
  return { title: d.pages.space.title, robots: { index: false, follow: false } };
}

export default async function Page({ params }: Props) {
  const { d } = await pageContext(params);
  return <div className="wrap py-12 lg:py-16"><SpaceHome t={d.pages.space} /></div>;
}
