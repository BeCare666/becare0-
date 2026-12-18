'use client';

import { CalendarPlus, ClipboardCheck, House, Layers, Menu } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { useSite } from '@/lib/site-context';

/** Barre basse sous 1024 px : le rendez-vous au centre, à portée de pouce. */
export function BottomNav({ path, onMenu }: { path: string; onMenu: () => void }) {
  const { d, href } = useSite();
  const cell = 'flex min-h-16 flex-col items-center justify-center gap-1 text-[11.5px] font-medium';
  const link = (to: string, label: string, Icon: typeof House) => {
    const on = to === '/' ? path === '/' : path.startsWith(to);
    return <Link href={href(to)} aria-current={on ? 'page' : undefined} className={cn(cell, on ? 'text-ember' : 'text-steel')}><Icon size={21} strokeWidth={1.8} />{label}</Link>;
  };
  return (
    <nav aria-label={d.a11y.mobile} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {link('/', d.nav.home, House)}
        {link('/solutions', d.nav.groups.solutions.title, Layers)}
        <Link href={href('/rendez-vous')} className={cn(cell, 'justify-end pb-[9px] text-night')}>
          <span className="-mt-7 grid h-14 w-14 place-items-center rounded-2xl bg-flame ring-4 ring-white"><CalendarPlus size={23} strokeWidth={1.9} /></span>
          {d.nav.book}
        </Link>
        {link('/diagnostic', d.nav.diagnostic, ClipboardCheck)}
        <button type="button" onClick={onMenu} aria-haspopup="dialog" className={cn(cell, 'text-steel')}><Menu size={21} strokeWidth={1.8} />{d.nav.menu}</button>
      </div>
    </nav>
  );
}
