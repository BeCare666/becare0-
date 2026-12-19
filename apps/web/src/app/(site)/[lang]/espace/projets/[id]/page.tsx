import { SpaceProject } from '@/components/site/client-space';
import { pageContext } from '@/lib/page';

type Props = { params: Promise<{ lang: string; id: string }> };
/** Suivi d’un projet par le client. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: Props) {
  const { d } = await pageContext(params);
  return { title: d.pages.space.title, robots: { index: false, follow: false } };
}

export default async function Page({ params }: Props) {
  const { d } = await pageContext(params);
  const { id } = await params;
  return <div className="wrap py-12 lg:py-16"><SpaceProject id={id} t={d.pages.space} /></div>;
}
