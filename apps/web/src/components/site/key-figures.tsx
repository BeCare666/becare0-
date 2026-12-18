import type { Figure } from '@/lib/content';

/** Chiffres gérés dans Admin › Expériences. Rien de publié : rien d'affiché. */
export function KeyFigures({ items, title }: { items: Figure[] | null; title: string }) {
  if (!items?.length) return null;
  return (
    <section aria-label={title} className="bg-white">
      <dl className="wrap grid grid-cols-2 gap-x-8 gap-y-10 py-14 lg:flex lg:justify-between lg:py-16">
        {items.map((f) => (
          <div key={f.id} className="flex min-w-0 flex-col-reverse justify-end">
            <dt className="mt-2 break-words text-[16px] text-steel lg:text-[17px]">{f.label}</dt>
            <dd className="font-display text-[44px] font-bold leading-none tracking-[-0.04em] tabular-nums lg:text-[60px]">{f.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
