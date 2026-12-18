import { Detail } from '@/components/site/detail';
import { getItem } from '@/lib/content';
import { pageContext, pageMeta, type SlugProps } from '@/lib/page';

/** Aucune fiche préparée à la compilation : chacune est créée à la première visite, puis mise en cache. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: SlugProps) {
  const { lang } = await pageContext(params);
  const { slug } = await params;
  const item = await getItem(lang, 'solutions', slug);
  return pageMeta(lang, `/solutions/${slug}`, item.title, item.excerpt, item.coverUrl);
}

export default async function Page({ params }: SlugProps) {
  const { lang, d } = await pageContext(params);
  const { slug } = await params;
  return <Detail lang={lang} d={d} kind="solutions" slug={slug} base="/solutions" back={d.nav.groups.solutions.title} others={d.pages.otherSolutions} />;
}
