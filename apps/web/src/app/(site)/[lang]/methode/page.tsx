import { PageHead } from '@/components/site/page-parts';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { photo } from '@/lib/photos';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/methode', d.nav.groups.company.items.method[0], d.pages.method.text);
}

export default async function Page({ params }: LangProps) {
  const { d } = await pageContext(params);
  const m = d.pages.method;
  return (
    <>
      <PageHead title={m.title} text={m.text} photo={photo('/methode')} />
      <ol className="wrap py-16 lg:py-24">
        {m.steps.map(([title, text, you, result], i) => {
          const last = i === m.steps.length - 1;
          return (
            <li key={title} className="relative grid gap-x-12 gap-y-6 pb-14 pl-16 last:pb-0 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:pl-24">
              {!last && <span aria-hidden className="absolute bottom-0 left-[22px] top-0 w-0.5 bg-night lg:left-[27px]" />}
              <span className={`absolute left-0 top-0 grid h-[46px] w-[46px] place-items-center rounded-full font-display text-[20px] font-bold lg:h-14 lg:w-14 lg:text-[24px] ${last ? 'bg-flame' : 'bg-night text-mist'}`}>{i + 1}</span>
              <div>
                <h2 className="pt-1 text-[30px] font-bold leading-tight tracking-[-0.03em] lg:text-[38px]">{title}</h2>
                <p className="mt-3 max-w-xl text-[17px] leading-[1.75] text-steel">{text}</p>
              </div>
              <dl className="self-start rounded-2xl bg-fog p-6 text-[16px] leading-relaxed">
                <dt className="font-semibold">{m.you}</dt><dd className="text-steel">{you}</dd>
                <dt className="mt-4 font-semibold">{m.result}</dt><dd className="text-steel">{result}</dd>
              </dl>
            </li>
          );
        })}
      </ol>
    </>
  );
}
