import type { Dict } from '@/i18n';
import type { Lang } from '@/i18n/config';
import type { Program } from '@/lib/content';
import { longDate } from '@/lib/money';
import { euros, fcfa } from '@/lib/price';

const fill = (text: string, v: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
/** Parité fixe : 1 € = 655,957 FCFA. */
const eur = (xof: number, lang: Lang) => euros(Math.round(xof / 655.957), lang);

/** Prix, dates et places d'un programme : tout vient de l'admin. */
export function ProgramFacts({ p, t, lang }: { p: Program; t: Dict['pages']['programs']; lang: Lang }) {
  const row = 'mt-5 border-t border-line pt-5';
  return (
    <div className="rounded-2xl border border-line bg-white p-7">
      <p className={`inline-block rounded-md px-2.5 py-1 text-[14px] font-semibold ${p.status === 'open' ? 'bg-flame text-night' : 'bg-fog text-night'}`}>{t.status[p.status]}</p>
      <dl>
        {!!p.price && <div className="mt-5">
          <dt className="text-[15px] text-steel">{t.price}</dt>
          <dd className="mt-1 font-display text-[28px] font-bold leading-tight tracking-tight">{fcfa(p.price, lang)}{p.months && <span className="block font-sans text-[16px] font-medium tracking-normal">{t.month}</span>}</dd>
          <dd className="mt-1 text-[15px] text-steel">{fill(t.about, { eur: eur(p.price, lang) })}</dd>
          <dd className="mt-3 text-[16px] leading-relaxed">{p.months ? fill(t.during, { n: p.months, total: fcfa(p.price * p.months, lang) }) : t.once}</dd>
        </div>}
        <div className={row}><dt className="text-[15px] text-steel">{t.dates}</dt><dd className="mt-1 text-[17px] font-semibold">{p.startsOn && p.endsOn ? fill(t.datesText, { from: longDate(p.startsOn, lang), to: longDate(p.endsOn, lang) }) : t.datesSoon}</dd></div>
        {p.places !== null && <div className={row}><dt className="text-[15px] text-steel">{t.places}</dt><dd className="mt-1 text-[17px] font-semibold">{fill(t.placesText, { left: p.placesLeft ?? 0, n: p.places })}</dd></div>}
      </dl>
    </div>
  );
}
