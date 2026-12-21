import { Detail } from '@/components/site/detail';
import { StorySections } from '@/components/site/story';
import { ButtonLink } from '@/components/ui/button';
import { getItem } from '@/lib/content';
import { pageContext, pageMeta, type SlugProps } from '@/lib/page';

/** Aucune fiche préparée à la compilation : chacune est créée à la première visite, puis mise en cache. */
export const generateStaticParams = () => [];

/** Solutions de l'admin complétées par des rubriques fixes. */
const EXTRA: Record<string, 'automatisation' | 'formation'> = { 'automatisation-ia': 'automatisation', 'formation-suivi': 'formation' };

export async function generateMetadata({ params }: SlugProps) {
  const { lang, d } = await pageContext(params);
  const { slug } = await params;
  const item = await getItem(lang, 'solutions', slug);
  const extra = EXTRA[slug];
  if (extra) return pageMeta(lang, `/solutions/${slug}`, d.pages.stories[extra].meta.title, d.pages.stories[extra].meta.text, item.coverUrl);
  return pageMeta(lang, `/solutions/${slug}`, item.title, item.excerpt, item.coverUrl);
}

export default async function Page({ params }: SlugProps) {
  const { lang, d, L } = await pageContext(params);
  const { slug } = await params;
  const extra = EXTRA[slug];
  const sections = extra && <StorySections s={d.pages.stories[extra]} t={d.pages.story} lang={lang} />;
  // La formation se présente d'abord comme un produit ; pour l'automatisation, l'explication vient avant la mission type.
  const training = extra === 'formation' && (
    <>
      {sections}
      <section className="wrap flex flex-col items-start gap-6 py-12 sm:flex-row sm:items-center sm:justify-between">
        {d.pages.story.trainingPrice && <p className="text-[20px] font-semibold">{d.pages.story.trainingPrice}</p>}
        <ButtonLink href={L('/rendez-vous')} className="shrink-0">{d.cta.book}</ButtonLink>
      </section>
    </>
  );
  return <Detail lang={lang} d={d} kind="solutions" slug={slug} base="/solutions" back={d.nav.groups.solutions.title} others={d.pages.otherSolutions} top={training}>{extra === 'automatisation' && sections}</Detail>;
}
