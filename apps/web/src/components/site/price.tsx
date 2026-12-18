import type { Dict } from '@/i18n';
import type { Lang } from '@/i18n/config';
import { fcfa } from '@/lib/price';

/** Durée et prix. Un prix masqué dans l'admin n'arrive jamais jusqu'ici : « sur devis ». */
export function Facts({ t, lang, price, duration, from = false }: { t: Dict['pages']['price']; lang: Lang; price?: number | null; duration?: string; from?: boolean }) {
  return (
    <dl className="rounded-2xl border border-line bg-white p-7">
      {duration && <div className="mb-5"><dt className="text-[15px] text-steel">{t.duration}</dt><dd className="mt-1 text-[19px] font-semibold">{duration}</dd></div>}
      <dt className="text-[15px] text-steel">{t.label}</dt>
      <dd className="mt-1 font-display text-[28px] font-bold leading-tight tracking-tight">{price ? <>{from && <span className="block font-sans text-[16px] font-medium tracking-normal text-steel">{t.from}</span>}{fcfa(price, lang)}</> : t.quote}</dd>
    </dl>
  );
}
