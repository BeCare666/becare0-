'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { barePath, LANGS, lp } from '@/i18n/config';
import { cn } from '@/lib/cn';
import { useSite } from '@/lib/site-context';

const NAMES = { fr: 'Français', en: 'English' };

/** Même page, autre langue. Toujours sur fond sombre. */
export function LangSwitch({ className }: { className?: string }) {
  const { lang, d } = useSite();
  const path = barePath(usePathname() || '/');
  return (
    <nav aria-label={d.a11y.language} className={cn('flex gap-1', className)}>
      {LANGS.map((l) => (
        <Link key={l} href={lp(l, path)} hrefLang={l} lang={l} aria-current={l === lang ? 'true' : undefined} aria-label={NAMES[l]}
          className={cn('grid min-h-7 min-w-9 place-items-center rounded-md text-[13px] font-semibold', l === lang ? 'bg-mist text-night' : 'text-haze hover:text-mist')}>
          {l.toUpperCase()}
        </Link>
      ))}
    </nav>
  );
}
