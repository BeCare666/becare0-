import { ArrowRight, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { Logo } from '@/components/brand/logo';
import { buttonClass, ButtonLink } from '@/components/ui/button';
import type { Dict } from '@/i18n';
import { lp, type Lang } from '@/i18n/config';
import { contacts, whatsappLink } from '@/lib/contacts';
import { isGroup, navMenu, type NavLink } from '@/lib/nav';
import type { SiteData } from '@/lib/site-data';

export function SiteFooter({ lang, d, site }: { lang: Lang; d: Dict; site: SiteData }) {
  const c = contacts(site);
  const wa = whatsappLink(site.settings, d.whatsapp.message);
  const menu = navMenu(d, site);
  const [solutions, company] = menu.filter(isGroup);
  const links = menu.filter((g): g is NavLink => !isGroup(g));
  const L = (p: string) => lp(lang, p);
  return (
    <footer className="bg-night pb-24 text-mist lg:pb-0">
      <div className="border-b border-night-line"><div className="wrap flex flex-col gap-8 py-16 lg:flex-row lg:items-end lg:justify-between lg:py-24">
        <div className="max-w-3xl">
          <h2 className="title-section">{d.final.title}</h2>
          <p className="mt-5 text-[17px] text-haze">{d.final.text}</p>
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
          {wa && <a href={wa} target="_blank" rel="noopener" className={buttonClass('primary')}><MessageCircle size={18} /> {d.cta.whatsapp}</a>}
          <ButtonLink href={L('/rendez-vous')} variant="outlineInverse">{d.cta.book} <ArrowRight size={17} /></ButtonLink>
        </div>
      </div></div>
      <div className="wrap grid gap-12 py-14 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <div>
          <Logo inverse />
          <p className="mt-5 max-w-xs text-[15px] leading-relaxed text-haze">{d.footer.tagline}</p>
          <ul className="mt-5 space-y-2 text-[15px]">
            {c.place && <li className="text-haze">{c.place}</li>}
            {c.direct.map((x) => <li key={x.href}><a href={x.href} className="hover:text-flame-2">{x.label}</a></li>)}
          </ul>
          {c.socials.length > 0 && <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[14px]">{c.socials.map((x) => <li key={x.href}><a href={x.href} rel="noopener" className="text-haze hover:text-mist">{x.label}</a></li>)}</ul>}
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
          {[solutions, { ...company, items: [...links, ...company.items] }].map((g) => (
            <div key={g.key}>
              <h3 className="text-[16px] font-bold">{g.title}</h3>
              <ul className="mt-4 space-y-1">{g.items.map((it) => <li key={it.href}><Link href={L(it.href)} className="inline-block py-1 text-[15px] text-haze hover:text-mist">{it.title}</Link></li>)}</ul>
            </div>
          ))}
          <div>
            <h3 className="text-[16px] font-bold">{d.footer.countries}</h3>
            <ul className="mt-4 space-y-1 text-[15px] text-haze">
              {([['/benin', d.footer.benin], ['/gabon', d.footer.gabon]] as const).map(([to, name]) => <li key={to}><Link href={L(to)} className="inline-block py-1 hover:text-mist">{name}</Link></li>)}
              <li className="py-1 leading-relaxed">{d.footer.remote}</li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-night-line"><div className="wrap flex flex-wrap gap-x-6 gap-y-2 py-6 text-[13.5px] text-haze">
        <span>© {new Date().getFullYear()} BeCare. {d.footer.rights}</span>
        <Link href={L('/espace')} className="hover:text-mist">{d.footer.space}</Link>
        <Link href={L('/mentions-legales')} className="hover:text-mist">{d.footer.legal}</Link>
        <Link href={L('/confidentialite')} className="hover:text-mist">{d.footer.privacy}</Link>
      </div></div>
    </footer>
  );
}
