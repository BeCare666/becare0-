'use client';

import { CalendarPlus, ChevronDown, ClipboardCheck, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Logo } from '@/components/brand/logo';
import { contacts } from '@/lib/contacts';
import { isGroup, type NavGroup, type NavLink } from '@/lib/nav';
import { useSite } from '@/lib/site-context';
import { LangSwitch } from './lang-switch';

/** Plein écran sur téléphone, 420 px sur tablette. Un seul groupe ouvert à la fois (attribut name de <details>). */
export function MobileMenu({ open, onClose, menu, path }: { open: boolean; onClose: () => void; menu: (NavGroup | NavLink)[]; path: string }) {
  const { d, href, site } = useSite();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (open && !el?.open) el?.showModal();
    if (!open && el?.open) el.close();
  }, [open]);
  const c = contacts(site);
  const tile = 'flex min-h-28 flex-col justify-between rounded-2xl p-4 text-[15px] font-semibold leading-tight';

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} aria-label={d.nav.menu}
      className="drawer m-0 ml-auto h-dvh max-h-none w-full max-w-none bg-mist text-night sm:w-[420px]">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between bg-night px-5 py-4">
          <Logo inverse />
          <div className="flex items-center gap-4">
            <LangSwitch />
            <button type="button" onClick={onClose} aria-label={d.a11y.closeMenu} className="grid h-11 w-11 place-items-center rounded-xl border border-haze/40 text-mist"><X size={20} /></button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <div className="grid grid-cols-2 gap-3">
            <Link href={href('/rendez-vous')} onClick={onClose} className={`${tile} bg-flame`}><CalendarPlus size={22} />{d.cta.book}</Link>
            <Link href={href('/diagnostic')} onClick={onClose} className={`${tile} bg-fog`}><ClipboardCheck size={22} />{d.cta.bar}</Link>
          </div>
          <div className="mt-5 divide-y divide-line border-y border-line">
            {menu.map((g) => (!isGroup(g) ? (
              <Link key={g.key} href={href(g.href)} onClick={onClose} aria-current={path === g.href ? 'page' : undefined} className="flex min-h-16 items-center gap-3.5 font-display text-[21px] font-bold tracking-tight"><g.icon size={21} strokeWidth={1.9} className="text-ember" />{g.title}</Link>
            ) : (
              <details key={g.key} name="menu" open={g.key === 'solutions'} className="group">
                <summary className="flex min-h-16 list-none items-center gap-3.5 font-display text-[21px] font-bold tracking-tight">
                  <g.icon size={21} strokeWidth={1.9} className="text-ember" /><span className="flex-1">{g.title}</span>
                  <ChevronDown size={19} className="transition-transform group-open:rotate-180" />
                </summary>
                <ul className="pb-4">
                  {[...g.items, ...g.more].map((it) => (
                    <li key={it.href}>
                      <Link href={href(it.href)} onClick={onClose} aria-current={path === it.href ? 'page' : undefined} className="block rounded-lg py-2.5 pl-9 pr-2 active:bg-fog aria-[current]:bg-fog">
                        <span className="block text-[16px] font-medium">{it.title}</span>
                        <span className="block text-[13.5px] text-steel">{it.text}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            )))}
          </div>
          {c.direct.length > 0 && <ul className="mt-5 space-y-1">{c.direct.map((x) => <li key={x.href}><a href={x.href} className="block py-2 font-medium">{x.label}</a></li>)}</ul>}
        </div>
      </div>
    </dialog>
  );
}
