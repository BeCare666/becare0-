'use client';

import {
  FolderKanban, HandCoins, UserCheck,
  Radar,
  Gauge,
  MailPlus,
  Award, Ban, Banknote, BarChart3, Bell, Briefcase, Scale, BookOpen, Building2, CalendarClock, CalendarDays, CircleHelp, ClipboardCheck, ExternalLink, FileText, Image as ImageIcon, Inbox, Layers, LayoutDashboard, LogOut, Megaphone, Menu, Phone, Presentation, ScrollText, Search, SearchCheck, Settings, Type, UserCog, UserRound, Users, UsersRound, X, type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Logo } from '@/components/brand/logo';
import { dayTime } from '@/lib/admin';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';
import { Dialog, field, ToastProvider } from './ui';

/** Seuls les modules qui existent figurent ici : les suivants s'ajoutent avec leur page. */
/** `admin` : lien réservé aux administrateurs. */
const GROUPS: { title: string; links: { href: string; label: string; icon: LucideIcon; admin?: true }[] }[] = [
  { title: 'Pilotage', links: [{ href: '/admin', label: 'Tableau de bord', icon: LayoutDashboard }, { href: '/admin/statistiques', label: 'Statistiques', icon: BarChart3 }] },
  {
    title: 'Commercial',
    links: [
      { href: '/admin/prospects', label: 'Prospects', icon: Users },
      { href: '/admin/diagnostics', label: 'Diagnostics', icon: ClipboardCheck },
      { href: '/admin/rendez-vous', label: 'Rendez-vous', icon: CalendarDays },
      { href: '/admin/creneaux', label: 'Créneaux', icon: CalendarClock },
      { href: '/admin/messages', label: 'Messages', icon: Inbox },
    ],
  },
  {
    title: 'Programmes BeCare',
    links: [
      { href: '/admin/programmes', label: 'Programmes', icon: HandCoins },
      { href: '/admin/candidatures', label: 'Candidatures', icon: UserCheck },
    ],
  },
  {
    title: 'Ventes',
    links: [
      { href: '/admin/devis', label: 'Devis', icon: FileText },
      { href: '/admin/projets', label: 'Projets', icon: FolderKanban },
      { href: '/admin/paiements', label: 'Paiements', icon: Banknote },
      { href: '/admin/diagnostics-approfondis', label: 'Diagnostics approfondis', icon: SearchCheck },
    ],
  },
  {
    title: 'Contenus',
    links: [
      { href: '/admin/contenus/solutions', label: 'Solutions', icon: Layers },
      { href: '/admin/contenus/secteurs', label: 'Secteurs', icon: Building2 },
      { href: '/admin/contenus/formations', label: 'Formations', icon: Presentation },
      { href: '/admin/experiences', label: 'Réalisations et chiffres', icon: Award },
      { href: '/admin/contenus/articles', label: 'Articles', icon: BookOpen },
      { href: '/admin/contenus/questions', label: 'Questions fréquentes', icon: CircleHelp },
      { href: '/admin/contenus/equipe', label: 'Équipe', icon: UsersRound },
    ],
  },
  {
    title: 'Prospection',
    links: [
      { href: '/admin/prospection/tableau-de-bord', label: 'Tableau de bord', icon: Gauge },
      { href: '/admin/prospection', label: 'Entreprises', icon: Briefcase },
      { href: '/admin/recherche-auto', label: 'Recherche automatique', icon: Radar },
      { href: '/admin/modeles-emails', label: 'Modèles d’emails', icon: MailPlus },
      { href: '/admin/desinscrits', label: 'Désinscrits', icon: Ban },
      { href: '/admin/regles-prospection', label: 'Règles par pays', icon: Scale },
    ],
  },
  { title: 'Publicité', links: [{ href: '/admin/contenus/campagnes', label: 'Pages de campagne', icon: Megaphone }] },
  {
    title: 'Site',
    links: [
      { href: '/admin/pages', label: 'Pages et menu', icon: Type },
      { href: '/admin/images', label: 'Images', icon: ImageIcon },
      { href: '/admin/coordonnees', label: 'Coordonnées', icon: Phone },
    ],
  },
  {
    title: 'Réglages',
    links: [
      { href: '/admin/parametres', label: 'Paramètres', icon: Settings },
      { href: '/admin/utilisateurs', label: 'Utilisateurs', icon: UserCog, admin: true },
      { href: '/admin/journal', label: 'Journal', icon: ScrollText, admin: true },
    ],
  },
];
const allowed = (role?: string) => GROUPS.map((g) => ({ ...g, links: g.links.filter((l) => !l.admin || role === 'ADMIN') }));

const matches = (href: string, path: string) => (href === '/admin' ? path === href : path === href || path.startsWith(`${href}/`));

function Nav({ path, role }: { path: string; role: string }) {
  // Le lien le plus précis l'emporte : « Tableau de bord » plutôt que « Entreprises » sur /admin/prospection/tableau-de-bord.
  const best = GROUPS.flatMap((g) => g.links.map((l) => l.href)).filter((h) => matches(h, path)).sort((a, b) => b.length - a.length)[0];
  return (
    <nav aria-label="Administration" className="space-y-7 px-3 py-5">
      {allowed(role).map((g) => (
        <div key={g.title}>
          <p className="px-3 pb-1.5 text-[13px] text-haze">{g.title}</p>
          <ul>
            {g.links.map((l) => {
              const on = l.href === best;
              return <li key={l.href}><Link href={l.href} aria-current={on ? 'page' : undefined} className={cn('flex min-h-11 items-center gap-3 rounded-lg px-3 text-[15px] font-medium', on ? 'bg-mist text-night' : 'text-mist hover:bg-night-2')}><l.icon size={18} strokeWidth={1.9} className={on ? 'text-ember' : 'text-haze'} />{l.label}</Link></li>;
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

interface Found { id: string; name: string; company: string | null; email: string }
/** Ctrl+K : modules et prospects, au clavier. */
function QuickSearch() {
  const { call, user } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Found[]>([]);
  const [at, setAt] = useState(0);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(true); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  useEffect(() => {
    setAt(0);
    if (q.trim().length < 2) { setFound([]); return; }
    let live = true;
    const t = setTimeout(() => { call<Found[]>(`/admin/search?q=${encodeURIComponent(q)}`).then((r) => { if (live) setFound(r); }, () => {}); }, 200);
    return () => { live = false; clearTimeout(t); };
  }, [q, call]);
  const items = [
    ...allowed(user?.role).flatMap((g) => g.links).filter((l) => l.label.toLowerCase().includes(q.trim().toLowerCase())).map((l) => ({ href: l.href, label: l.label, note: '', Icon: l.icon })),
    ...found.map((f) => ({ href: `/admin/prospects/${f.id}`, label: f.name, note: f.company || f.email, Icon: UserRound })),
  ];
  const close = () => { setOpen(false); setQ(''); };
  const go = (href: string) => { close(); router.push(href); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex min-h-11 w-full max-w-sm items-center gap-2.5 rounded-lg border border-line bg-white px-3.5 text-[15px] text-steel hover:border-steel"><Search size={17} /><span className="flex-1 text-left">Rechercher</span><kbd className="hidden font-sans text-[13px] sm:inline">Ctrl K</kbd></button>
      <Dialog open={open} onClose={close} title="Rechercher">
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} aria-label="Module, nom, entreprise, email ou téléphone" placeholder="Module, nom, entreprise, téléphone…" className={field}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setAt(Math.min(at + 1, items.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setAt(Math.max(at - 1, 0)); }
            if (e.key === 'Enter' && items[at]) go(items[at].href);
          }} />
        <ul className="mt-3 max-h-80 overflow-y-auto">
          {items.map((r, i) => <li key={r.href}><button type="button" onClick={() => go(r.href)} onMouseEnter={() => setAt(i)} className={cn('flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-[15px]', i === at && 'bg-fog')}><r.Icon size={17} className="shrink-0 text-steel" /><span className="font-medium">{r.label}</span><span className="truncate text-steel">{r.note}</span></button></li>)}
          {!items.length && <li className="px-3 py-3 text-[15px] text-steel">Aucun résultat.</li>}
        </ul>
      </Dialog>
    </>
  );
}

interface Notif { id: string; title: string; body: string | null; href: string | null; readAt: string | null; createdAt: string }
function Notifications() {
  const { call } = useAuth();
  const { data, setData, reload } = useApi<{ items: Notif[]; unread: number }>('/admin/notifications');
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) void reload(); }, 60_000); return () => clearInterval(t); }, [reload]);
  useEffect(() => {
    if (!open) return;
    const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc); };
  }, [open]);
  const toggle = () => {
    setOpen(!open);
    if (!open && data?.unread) call('/admin/notifications/read', { body: {} }).then(() => setData({ ...data, unread: 0 }), () => {});
  };
  return (
    <div ref={box} className="sm:relative">
      <button type="button" onClick={toggle} aria-expanded={open} aria-label={data?.unread ? `Notifications, ${data.unread} non lues` : 'Notifications'} className="relative grid h-11 w-11 place-items-center rounded-lg hover:bg-fog">
        <Bell size={20} />{!!data?.unread && <span className="absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-flame px-1 text-[12px] font-bold tabular-nums">{data.unread > 99 ? '99+' : data.unread}</span>}
      </button>
      {open && (
        <div className="absolute inset-x-4 top-[68px] z-40 max-h-[70vh] overflow-y-auto rounded-2xl border border-line bg-white shadow-xl sm:inset-x-auto sm:right-0 sm:top-13 sm:w-96">
          {data?.items.length ? <ul className="divide-y divide-line">{data.items.map((n) => (
            <li key={n.id}><Link href={n.href ?? '/admin'} onClick={() => setOpen(false)} className="block px-5 py-3.5 hover:bg-mist">
              <span className={cn('block text-[15px]', !n.readAt && 'font-semibold')}>{n.title}</span><span className="block text-[14px] text-steel">{n.body}</span><span className="mt-0.5 block text-[13px] text-steel">{dayTime(n.createdAt)}</span>
            </Link></li>))}</ul> : <p className="px-5 py-6 text-[15px] text-steel">Aucune notification.</p>}
        </div>
      )}
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, ready, logout } = useAuth();
  const path = usePathname() ?? '/admin';
  const router = useRouter();
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (ready && !user) router.replace('/admin/connexion'); }, [ready, user, router]);
  useEffect(() => { drawer.current?.close(); }, [path]);
  if (!user) return <p role="status" className="p-8 text-[16px] text-steel">Chargement…</p>;

  const side = (
    <>
      <div className="flex-1 overflow-y-auto"><Nav path={path} role={user.role} /></div>
      <div className="border-t border-night-line p-3">
        <p className="px-3 py-2 text-[14.5px] font-semibold">{user.firstName} {user.lastName}<span className="block text-[13.5px] font-normal text-haze">{user.role === 'ADMIN' ? 'Administrateur' : 'Éditeur'}</span></p>
        <a href="/" target="_blank" rel="noopener" className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-[15px] hover:bg-night-2"><ExternalLink size={17} className="text-haze" /> Voir le site</a>
        <button type="button" onClick={() => void logout()} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-[15px] hover:bg-night-2"><LogOut size={17} className="text-haze" /> Se déconnecter</button>
      </div>
    </>
  );
  return (
    <ToastProvider>
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-night text-mist lg:flex"><Link href="/admin" aria-label="Tableau de bord" className="flex h-[72px] shrink-0 items-center px-6"><Logo inverse /></Link>{side}</aside>
      <dialog ref={drawer} aria-label="Menu" onClick={(e) => { if (e.target === drawer.current) drawer.current?.close(); }} className="drawer m-0 ml-auto h-dvh max-h-none w-[min(20rem,100vw)] max-w-none bg-night p-0 text-mist lg:hidden">
        <div className="flex h-full flex-col"><div className="flex h-[72px] shrink-0 items-center justify-between pl-6 pr-4"><Logo inverse /><button type="button" aria-label="Fermer le menu" onClick={() => drawer.current?.close()} className="grid h-11 w-11 place-items-center rounded-lg hover:bg-night-2"><X size={20} /></button></div>{side}</div>
      </dialog>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-[72px] items-center gap-3 border-b border-line bg-mist px-4 sm:px-8">
          <Link href="/admin" aria-label="Tableau de bord" className="hidden sm:block lg:hidden"><Logo /></Link>
          <QuickSearch />
          <div className="ml-auto flex items-center gap-1"><Notifications /><button type="button" aria-label="Ouvrir le menu" aria-haspopup="dialog" onClick={() => drawer.current?.showModal()} className="grid h-11 w-11 place-items-center rounded-lg hover:bg-fog lg:hidden"><Menu size={21} /></button></div>
        </header>
        <main className="mx-auto max-w-[88rem] px-4 py-8 sm:px-8 lg:py-10">{children}</main>
      </div>
    </ToastProvider>
  );
}
