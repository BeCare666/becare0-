import { ArrowRight, MessageCircle } from 'lucide-react';
import Image from 'next/image';
import { ContactForm } from '@/components/site/contact-form';
import { Markdown } from '@/components/site/markdown';
import { whatsappLink } from '@/lib/contacts';
import { buttonClass, ButtonLink } from '@/components/ui/button';
import { getItem } from '@/lib/content';
import { pageContext, pageMeta, type SlugProps } from '@/lib/page';
import { getSiteData } from '@/lib/site-data';

/** Page d'arrivée d'une publicité : un problème, une action. Hors menus et hors moteurs de recherche. */
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: SlugProps) {
  const { lang } = await pageContext(params);
  const { slug } = await params;
  const c = await getItem(lang, 'landings', slug);
  return { ...(await pageMeta(lang, `/c/${slug}`, c.title, c.excerpt, c.coverUrl)), robots: { index: false } };
}

export default async function Page({ params }: SlugProps) {
  const { lang, d, L } = await pageContext(params);
  const { slug } = await params;
  const [c, { settings }] = await Promise.all([getItem(lang, 'landings', slug), getSiteData(lang)]);
  const t = d.pages.landing;
  const wa = whatsappLink(settings, `${d.whatsapp.message}\n${c.title}`);
  // Action WhatsApp sans numéro renseigné : le formulaire prend le relais, le bouton n'est jamais mort.
  const action = c.action === 'whatsapp' && !wa ? 'contact' : c.action ?? 'diagnostic';
  const button = (className: string) => action === 'whatsapp'
    ? <a href={wa!} target="_blank" rel="noopener" className={buttonClass('primary', className)}><MessageCircle size={18} /> {d.whatsapp.label}</a>
    : action === 'contact' ? <a href="#ecrire" className={buttonClass('primary', className)}>{t.contact} <ArrowRight size={17} /></a>
      : <ButtonLink href={L(action === 'booking' ? '/rendez-vous' : '/diagnostic')} className={className}>{t[action]} <ArrowRight size={17} /></ButtonLink>;
  return (
    <>
      <section className="bg-night text-mist"><div className={`wrap grid items-center gap-12 py-14 lg:py-24 ${c.coverUrl ? 'lg:grid-cols-2' : ''}`}>
        <div>
          <h1 className="title-page max-w-4xl">{c.title}</h1>
          <p className="mt-6 max-w-2xl text-[19px] leading-relaxed text-haze">{c.excerpt}</p>
          {button('mt-9 w-full sm:w-auto')}
        </div>
        {c.coverUrl && <div className="relative aspect-[4/3] overflow-hidden rounded-2xl"><Image src={c.coverUrl} alt="" fill priority sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" /></div>}
      </div></section>
      <div className="wrap py-16 lg:py-24">
        <Markdown text={c.body} lang={lang} split />
        {action !== 'contact' && button('mt-12 w-full sm:w-auto')}
      </div>
      {action === 'contact' && <section id="ecrire" className="bg-white"><div className="wrap max-w-3xl py-16 lg:py-24"><h2 className="title-section mb-10">{d.pages.contact.title}</h2><ContactForm topics={d.pages.topics} t={d.pages.contact} f={d.pages.form} subjects={[c.title]} /></div></section>}
    </>
  );
}
