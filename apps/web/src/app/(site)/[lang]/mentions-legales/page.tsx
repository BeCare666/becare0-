import { PageHead } from '@/components/site/page-parts';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { getSiteData } from '@/lib/site-data';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/mentions-legales', d.pages.legal.title, d.pages.legal.metaText);
}

const FIELDS = ['name', 'form', 'rccm', 'ifu', 'address', 'director'] as const;

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const t = d.pages.legal;
  const { settings } = await getSiteData(lang);
  const rows = FIELDS.map((k) => [t.fields[k], settings[`legal.${k}`] ?? (k === 'name' ? 'BeCare' : '')]).filter(([, v]) => v);
  const row = 'grid gap-x-10 gap-y-4 border-t border-line py-9 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]';
  const h = 'text-[25px] font-bold leading-tight tracking-[-0.025em]';
  return (
    <>
      <PageHead title={t.title} />
      <div className="wrap py-16 lg:py-24"><div className="max-w-5xl border-b border-line text-[17px] leading-[1.75] text-steel">
        <section className={row}><h2 className={`${h} text-night`}>{t.publisher}</h2><dl className="space-y-1">{rows.map(([k, v]) => <div key={k}><dt className="inline font-semibold text-night">{k}{lang === 'fr' ? ' ' : ''}: </dt><dd className="inline">{v}</dd></div>)}</dl></section>
        <section className={row}><h2 className={`${h} text-night`}>{t.hosting}</h2><p>{t.hostingText}</p></section>
        <section className={row}><h2 className={`${h} text-night`}>{t.rights}</h2><p>{t.rightsText}</p></section>
      </div></div>
    </>
  );
}
