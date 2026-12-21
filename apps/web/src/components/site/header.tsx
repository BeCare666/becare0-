'use client';

import { ArrowRight, ChevronDown, Menu } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Logo } from '@/components/brand/logo';
import { buttonClass } from '@/components/ui/button';
import { barePath } from '@/i18n/config';
import { cn } from '@/lib/cn';
import { contacts } from '@/lib/contacts';
import { isGroup, navMenu, type NavGroup } from '@/lib/nav';
import { useSite } from '@/lib/site-context';
import { BottomNav } from './bottom-nav';
import { LangSwitch } from './lang-switch';
import { MobileMenu } from './mobile-menu';

export function SiteHeader() {
  const { d, href, site } = useSite();
  const pathname = usePathname() || '/';
  const path = barePath(pathname);
  const [open, setOpen] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const menu = navMenu(d, site);

  useEffect(() => { setOpen(null); setDrawer(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      bar.current?.querySelector<HTMLElement>(`[data-trigger="${open}"]`)?.focus();
      setOpen(null);
    };
    const outside = (e: Event) => { if (!bar.current?.contains(e.target as Node)) setOpen(null); };
    document.addEventListener('keydown', esc);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => { document.removeEventListener('keydown', esc); document.removeEventListener('pointerdown', outside); document.removeEventListener('focusin', outside); };
  }, [open]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Survol à la souris seulement : au doigt, « mouseenter » précède le clic et refermerait le menu.
  const hover = (e: React.PointerEvent, key: string | null) => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(key), key ? 110 : 180);
  };
  const current = menu.filter(isGroup).find((g) => g.key === open);

  // Page de campagne : aucun menu, pour ne proposer qu'une seule action.
  if (path.startsWith('/c/')) return <header className="bg-night"><div className="wrap flex h-[72px] items-center justify-between"><Link href={href('/')} aria-label={d.a11y.home}><Logo inverse /></Link><LangSwitch /></div></header>;

  return (
    <>
      <div className="hidden bg-night text-mist sm:block">
        <div className="wrap flex h-10 items-center justify-between gap-6 text-[13px]">
          <Link href={href('/diagnostic')} className="inline-flex items-center gap-2 font-medium hover:text-flame-2">
            <span className="h-2 w-2 rounded-full bg-flame" /> {d.cta.bar} <ArrowRight size={14} />
          </Link>
          <div className="flex items-center gap-5 text-haze">
            {contacts(site).direct.slice(0, 3).map((c) => <a key={c.href} href={c.href} className="hidden hover:text-mist md:inline">{c.label}</a>)}
            <Link href={href('/espace')} className="font-medium hover:text-mist">{d.footer.space}</Link>
            <LangSwitch />
          </div>
        </div>
      </div>

      <header ref={bar} className="sticky top-0 z-40 border-b border-line bg-mist" onPointerLeave={(e) => hover(e, null)}>
        <div className="wrap flex h-[72px] items-center gap-8">
          <Link href={href('/')} aria-label={d.a11y.home} className="flex"><Logo /></Link>
          <nav aria-label={d.a11y.main} className="hidden h-full items-center gap-1 lg:flex">
            {menu.map((g) => {
              const look = 'inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[15px] font-medium transition-colors hover:bg-fog xl:px-4';
              const underline = 'underline decoration-flame decoration-2 underline-offset-8';
              if (!isGroup(g)) return <Link key={g.key} href={href(g.href)} aria-current={path === g.href ? 'page' : undefined} onPointerEnter={(e) => hover(e, null)} className={cn(look, (g.href === '/' ? path === '/' : path.startsWith(g.href)) && underline)}>{g.title}</Link>;
              const active = [...g.items, ...g.more].some((i) => path.startsWith(i.href));
              return (
                <button key={g.key} type="button" data-trigger={g.key} aria-expanded={open === g.key} aria-controls="mega"
                  onPointerEnter={(e) => hover(e, g.key)} onClick={() => { clearTimeout(timer.current); setOpen(open === g.key ? null : g.key); }}
                  className={cn(look, open === g.key && 'bg-fog', active && underline)}>
                  {g.title} <ChevronDown size={15} className={cn('transition-transform', open === g.key && 'rotate-180')} />
                </button>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {/* Sous 640 px, le rendez-vous est déjà au centre de la barre basse. */}
            <span className="hidden sm:block"><Link href={href('/rendez-vous')} className={buttonClass('primary')}>{d.cta.book}</Link></span>
            <button type="button" onClick={() => setDrawer(true)} aria-label={d.a11y.openMenu} aria-haspopup="dialog" className="grid h-11 w-11 place-items-center rounded-xl border border-night/20 hover:bg-white lg:hidden"><Menu size={20} /></button>
          </div>
        </div>
        <div id="mega" className="hidden lg:block">{current && <MegaPanel key={current.key} g={current} path={path} />}</div>
      </header>
      <MobileMenu open={drawer} onClose={() => setDrawer(false)} menu={menu} path={path} />
      <BottomNav path={path} onMenu={() => setDrawer(true)} />
    </>
  );
}

function MegaPanel({ g, path }: { g: NavGroup; path: string }) {
  const { d, href, site } = useSite();
  const img = site.images[`menu.${g.key}`];
  return (
    <div className="absolute inset-x-0 top-full border-b border-line bg-white shadow-[0_24px_40px_-28px_rgb(21_34_43/.5)]">
      <div className="wrap grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
        <ul className="grid grid-cols-2 content-start gap-x-6 gap-y-1">
          {g.items.map((it) => (
            <li key={it.href}>
              <Link href={href(it.href)} aria-current={path === it.href ? 'page' : undefined} className="group flex gap-4 rounded-xl p-3.5 hover:bg-mist aria-[current]:bg-mist">
                <it.icon size={22} strokeWidth={1.8} className="mt-0.5 shrink-0 text-ember" />
                <span>
                  <span className="block font-semibold">{it.title}</span>
                  <span className="mt-0.5 block text-[14px] leading-snug text-steel">{it.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {g.more.length > 0 && (
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-t border-line px-3.5 pt-4 text-[14.5px] text-steel">{d.nav.more}
            {g.more.map((it) => <Link key={it.href} href={href(it.href)} className="font-medium text-night underline-offset-4 hover:underline">{it.title}</Link>)}
          </p>
        )}
        </div>
        <Link href={href(g.feature.href)} className="group relative flex min-h-52 flex-col justify-end overflow-hidden rounded-2xl bg-night p-6 text-mist">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {img && <img src={img.url} alt={img.alt} className="absolute inset-0 h-full w-full object-cover opacity-30" />}
          <span className="relative font-display text-[23px] font-bold leading-tight tracking-tight">{g.feature.title}</span>
          <span className="relative mt-2 text-[14px] leading-relaxed text-haze">{g.feature.text}</span>
          <span className="relative mt-5 inline-flex items-center gap-2 text-[14px] font-semibold text-flame-2">{g.feature.cta} <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" /></span>
        </Link>
      </div>
    </div>
  );
}
