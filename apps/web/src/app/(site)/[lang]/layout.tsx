import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { WhatsAppButton } from '@/components/site/whatsapp';
import { Campaign } from '@/components/site/campaign';
import { Conversions } from '@/components/site/conversions';
import { ErrorBoundary } from '@/components/site/error-boundary';
import { SiteFooter } from '@/components/site/footer';
import { SiteHeader } from '@/components/site/header';
import { getDict } from '@/i18n';
import { isLang, LANGS } from '@/i18n/config';
import { fontClass } from '@/lib/fonts';
import { SiteProvider } from '@/lib/site-context';
import { getSiteData } from '@/lib/site-data';
import { contacts } from '@/lib/contacts';
import { indexable, SITE_URL } from '@/lib/seo';
import '../../globals.css';

type Props = { params: Promise<{ lang: string }> };

export const viewport: Viewport = { themeColor: '#15222B' };
export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { meta } = await getDict(lang);
  const share = (await getSiteData(lang)).images.share;
  return {
    metadataBase: new URL(SITE_URL),
    ...(indexable() ? {} : { robots: { index: false, follow: false } }),
    ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } } : {}),
    title: { default: meta.title, template: '%s · BeCare' },
    description: meta.description,
    openGraph: { siteName: 'BeCare', type: 'website', locale: lang === 'fr' ? 'fr_FR' : 'en_GB', title: meta.title, description: meta.description, ...(share ? { images: [share.url] } : {}) },
  };
}

function organization(site: Awaited<ReturnType<typeof getSiteData>>, lang: string) {
  const c = contacts(site);
  const s = site.settings;
  const data = {
    '@context': 'https://schema.org', '@type': ['Organization', 'LocalBusiness'], name: 'BeCare', url: `${SITE_URL}${lang === 'en' ? '/en' : ''}`, logo: `${SITE_URL}/icon.svg`,
    ...(s['contact.email'] ? { email: s['contact.email'] } : {}),
    ...(s['contact.phone'] ? { telephone: s['contact.phone'] } : {}),
    ...(c.place ? { address: c.place } : {}),
    areaServed: ['Bénin', 'Gabon'].map((name) => ({ '@type': 'Country', name })),
    ...(c.socials.length ? { sameAs: c.socials.map((x) => x.href) } : {}),
  };
  // « < » échappé : aucun texte de l'admin ne peut fermer la balise script.
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export default async function SiteLayout({ children, params }: Props & { children: React.ReactNode }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = await getDict(lang);
  const { pages: _pages, ...client } = d;
  const site = await getSiteData(lang);
  return (
    <html lang={lang} className={fontClass}>
      <body>
        {/* Fiche de l'entreprise pour les moteurs de recherche : seulement ce qui est renseigné dans l'admin. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: organization(site, lang) }} />
        <a href="#contenu" className="fixed left-4 top-0 z-50 -translate-y-full rounded-b-lg bg-flame px-4 py-3 font-semibold focus:translate-y-0">{d.a11y.skip}</a>
        <SiteProvider lang={lang} d={client} site={{ ...site, texts: {} }}>
          <Campaign />
          <Conversions />
          <SiteHeader />
          <WhatsAppButton />
          <main id="contenu"><ErrorBoundary>{children}</ErrorBoundary></main>
        </SiteProvider>
        <SiteFooter lang={lang} d={d} site={site} />
      </body>
    </html>
  );
}
