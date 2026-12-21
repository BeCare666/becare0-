import { Markdown } from '@/components/site/markdown';
import { PageHead } from '@/components/site/page-parts';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/confidentialite', d.pages.privacy.title, d.pages.privacy.metaText);
}

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return <><PageHead title={d.pages.privacy.title} meta={d.pages.privacy.updated} /><div className="wrap py-16 lg:py-24"><div className="max-w-5xl"><Markdown text={d.pages.privacy.body} lang={lang} split /></div></div></>;
}
