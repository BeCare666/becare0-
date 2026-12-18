import {
  BadgeCheck, BookOpen, Bot, Briefcase, Building2, CircleHelp, ClipboardCheck, Compass, Globe, GraduationCap, Handshake, HeartPulse, Layers, Mail, Presentation, Route, ShoppingBag, Users, type LucideIcon,
} from 'lucide-react';
import type { ClientDict } from '@/i18n';
import { arrange, COMPANY_LINKS } from './layout';
import type { MenuEntry, SiteData } from './site-data';

export interface NavItem { href: string; title: string; text: string; icon: LucideIcon }
export interface NavGroup { key: 'solutions' | 'sectors' | 'company'; title: string; icon: LucideIcon; items: NavItem[]; feature: { title: string; text: string; cta: string; href: string } }

/** Icônes proposées dans l'admin pour une solution ou un secteur. */
export const CONTENT_ICONS: Record<string, [LucideIcon, string]> = {
  auto: [Bot, 'Robot'], digital: [Layers, 'Couches'], online: [Globe, 'Globe'], training: [GraduationCap, 'Formation'], audit: [ClipboardCheck, 'Liste de contrôle'],
  retail: [ShoppingBag, 'Commerce'], services: [Briefcase, 'Mallette'], education: [BookOpen, 'Livre'], health: [HeartPulse, 'Santé'], ngo: [Handshake, 'Poignée de main'],
};
export const contentIcon = (key: string): LucideIcon => CONTENT_ICONS[key]?.[0] ?? Layers;

const COMPANY: Record<(typeof COMPANY_LINKS)[number], [string, LucideIcon]> = {
  about: ['/a-propos', Users], method: ['/methode', Route], work: ['/realisations', BadgeCheck], trainings: ['/formations', Presentation], resources: ['/ressources', BookOpen], faq: ['/faq', CircleHelp], contact: ['/contact', Mail],
};

export function navGroups(d: ClientDict, { has, menu, layouts }: Pick<SiteData, 'has' | 'menu' | 'layouts'>): NavGroup[] {
  const t = d.nav.groups;
  const group = (key: NavGroup['key'], icon: LucideIcon, href: string, items: NavItem[]): NavGroup => ({ key, icon, items, title: t[key].title, feature: { title: t[key].feature[0], text: t[key].feature[1], cta: t[key].feature[2], href } });
  const contents = (list: MenuEntry[], base: string) => list.map((m) => ({ href: `${base}/${m.slug}`, title: m.title, text: m.short, icon: contentIcon(m.icon) }));
  // Une rubrique sans contenu publié n'apparaît pas.
  const empty = { work: !has.cases, resources: !has.articles, trainings: !has.trainings } as Record<string, boolean>;
  return [
    group('solutions', Layers, '/diagnostic', contents(menu.solutions, '/solutions')),
    group('sectors', Building2, '/contact', contents(menu.sectors, '/secteurs')),
    group('company', Compass, '/rendez-vous', arrange(COMPANY_LINKS, layouts.company).filter((b) => b.on && !empty[b.key]).map(({ key }) => {
      const texts = t.company.items[key];
      return { href: COMPANY[key][0], icon: COMPANY[key][1], title: texts[0], text: texts[1] };
    })),
  ];
}
