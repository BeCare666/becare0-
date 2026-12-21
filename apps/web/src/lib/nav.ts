import {
  BadgeCheck, BookOpen, Briefcase, CircleHelp, ClipboardCheck, Compass, Globe, GraduationCap, Handshake, HeartPulse, House, Layers, Mail, Presentation, ReceiptText, Route, ShoppingBag, Smartphone, Tag, Users, Workflow, type LucideIcon,
} from 'lucide-react';
import type { ClientDict, Dict } from '@/i18n';
import { arrange, COMPANY_LINKS } from './layout';
import type { MenuEntry, SiteData } from './site-data';

export interface NavItem { href: string; title: string; text: string; icon: LucideIcon }
export interface NavGroup { key: 'solutions' | 'company'; title: string; icon: LucideIcon; items: NavItem[]; more: NavItem[]; feature: { title: string; text: string; cta: string; href: string } }
export interface NavLink { key: string; title: string; icon: LucideIcon; href: string }

/** Icônes proposées dans l'admin pour une solution ou un secteur. */
export const CONTENT_ICONS: Record<string, [LucideIcon, string]> = {
  auto: [Workflow, 'Enchaînement'], digital: [Layers, 'Couches'], online: [Globe, 'Globe'], training: [GraduationCap, 'Formation'], audit: [ClipboardCheck, 'Liste de contrôle'],
  retail: [ShoppingBag, 'Commerce'], services: [Briefcase, 'Mallette'], education: [BookOpen, 'Livre'], health: [HeartPulse, 'Santé'], ngo: [Handshake, 'Poignée de main'],
};
export const contentIcon = (key: string): LucideIcon => CONTENT_ICONS[key]?.[0] ?? Layers;

const OFFERS: [keyof ClientDict['nav']['offers'], string, LucideIcon][] = [
  ['invoice', '/facture-electronique', ReceiptText],
  ['commerce', '/solutions/commerce', ShoppingBag], ['schools', '/solutions/ecoles', GraduationCap], ['firms', '/solutions/cabinets', Briefcase],
  ['automation', '/solutions/automatisation-ia', Workflow], ['platforms', '/solutions/plateformes', Globe], ['training', '/solutions/formation-suivi', Presentation],
];
/** Contenus de l'admin déjà présentés par une page ci-dessus : absents de la liste « Aussi ». */
const COVERED = ['automatisation-ia', 'presence-en-ligne', 'formation-suivi', 'commerce', 'services', 'education'];

/** Offres mises en avant, puis le reste : application mobile, autres solutions et autres secteurs de l'admin. */
export function offerItems(d: ClientDict, menu: SiteData['menu']) {
  const item = (key: keyof ClientDict['nav']['offers'], href: string, icon: LucideIcon): NavItem => ({ href, icon, title: d.nav.offers[key][0], text: d.nav.offers[key][1] });
  const rest = (list: MenuEntry[], base: string) => list.filter((m) => !COVERED.includes(m.slug)).map((m): NavItem => ({ href: `${base}/${m.slug}`, title: m.title, text: m.short, icon: contentIcon(m.icon) }));
  return { main: OFFERS.map((o) => item(...o)), more: [item('app', '/solutions/application-mobile', Smartphone), ...rest(menu.solutions, '/solutions'), ...rest(menu.sectors, '/secteurs')] };
}

const COMPANY: Record<(typeof COMPANY_LINKS)[number], [string, LucideIcon]> = {
  about: ['/a-propos', Users], method: ['/methode', Route], trainings: ['/formations', Presentation], faq: ['/faq', CircleHelp], contact: ['/contact', Mail],
};

export function navGroups(d: ClientDict, { has, menu, layouts }: Pick<SiteData, 'has' | 'menu' | 'layouts'>): NavGroup[] {
  const t = d.nav.groups;
  const group = (key: NavGroup['key'], icon: LucideIcon, href: string, items: NavItem[], more: NavItem[] = []): NavGroup => ({ key, icon, items, more, title: t[key].title, feature: { title: t[key].feature[0], text: t[key].feature[1], cta: t[key].feature[2], href } });
  const offers = offerItems(d, menu);
  // Une rubrique sans contenu publié n'apparaît pas.
  const empty = { trainings: !has.trainings } as Record<string, boolean>;
  return [
    group('solutions', Layers, '/diagnostic', offers.main, offers.more),
    group('company', Compass, '/rendez-vous', arrange(COMPANY_LINKS, layouts.company).filter((b) => b.on && !empty[b.key]).map(({ key }) => {
      const texts = t.company.items[key];
      return { href: COMPANY[key][0], icon: COMPANY[key][1], title: texts[0], text: texts[1] };
    })),
  ];
}

/** Menu principal, dans l'ordre : Accueil, Solutions, Réalisations, Tarifs, Ressources, BeCare. */
export function navMenu(d: ClientDict, site: Pick<SiteData, 'has' | 'menu' | 'layouts'>): (NavGroup | NavLink)[] {
  const [solutions, company] = navGroups(d, site);
  const t = d.nav.links;
  return [
    { key: 'home', title: t.home, icon: House, href: '/' },
    solutions,
    { key: 'work', title: t.work, icon: BadgeCheck, href: '/realisations' },
    { key: 'pricing', title: t.pricing, icon: Tag, href: '/tarifs' },
    ...(site.has.articles ? [{ key: 'resources', title: t.resources, icon: BookOpen, href: '/ressources' }] : []),
    company,
  ];
}
export const isGroup = (g: NavGroup | NavLink): g is NavGroup => 'items' in g;

/** Sujets proposés dans les formulaires : les deux offres gratuites d'abord, puis les offres. */
export const subjects = (d: Dict): string[] => [d.pages.topics.invoice, d.pages.topics.audit, ...OFFERS.slice(1).map(([key]) => d.nav.offers[key][0]), d.pages.form.other];
