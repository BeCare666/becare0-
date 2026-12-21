import { storyMeta, StoryPage } from '@/components/site/story';
import { pageContext, type LangProps } from '@/lib/page';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return storyMeta(lang, d, 'factureBenin');
}

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return <StoryPage lang={lang} d={d} id="factureBenin" />;
}
