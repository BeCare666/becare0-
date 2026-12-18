import Image from 'next/image';
import { KeyFigures } from '@/components/site/key-figures';
import { PageHead } from '@/components/site/page-parts';
import { getList, type Figure, type Member } from '@/lib/content';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { getSiteData } from '@/lib/site-data';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/a-propos', d.nav.groups.company.items.about[0], d.pages.about.text);
}

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const a = d.pages.about;
  const photo = (await getSiteData(lang)).images.about;
  const [team, figures] = await Promise.all([getList<Member>(lang, 'team'), getList<Figure>(lang, 'figures')]);
  return (
    <>
      <PageHead title={a.title} text={a.text} />
      <KeyFigures items={figures} title={d.pages.figures} />
      {photo && <div className="wrap pt-16 lg:pt-24"><div className="relative aspect-[4/3] overflow-hidden rounded-3xl sm:aspect-[21/9]"><Image src={photo.url} alt={photo.alt} fill sizes="(min-width: 1280px) 1216px, 100vw" className="object-cover" /></div></div>}
      <section className="wrap grid gap-12 py-16 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-20 lg:py-24">
        <h2 className="title-section">{a.beliefsTitle}</h2>
        <dl className="border-b border-line">
          {a.beliefs.map(([t, x]) => (
            <div key={t} className="grid gap-x-10 gap-y-2 border-t border-line py-7 md:grid-cols-[minmax(0,4fr)_minmax(0,6fr)]">
              <dt className="font-display text-[23px] font-bold leading-snug tracking-tight">{t}</dt><dd className="text-[17px] leading-relaxed text-steel">{x}</dd>
            </div>
          ))}
        </dl>
      </section>
      {!!team?.length && (
        <section className="bg-white"><div className="wrap py-16 lg:py-24">
          <h2 className="title-section">{a.team}</h2>
          <ul className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((m) => (
              <li key={m.id}>
                {m.photoUrl && <div className="relative mb-5 aspect-[4/5] overflow-hidden rounded-2xl bg-fog"><Image src={m.photoUrl} alt="" fill sizes="(min-width: 1024px) 390px, 50vw" className="object-cover" /></div>}
                <h3 className="text-[22px] font-bold tracking-tight">{m.name}</h3>
                <p className="text-[16px] font-medium text-ember">{m.role}</p>
                {m.bio && <p className="mt-3 text-[16px] leading-relaxed text-steel">{m.bio}</p>}
              </li>
            ))}
          </ul>
        </div></section>
      )}
    </>
  );
}
