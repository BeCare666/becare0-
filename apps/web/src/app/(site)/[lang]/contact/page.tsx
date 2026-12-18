import { ContactForm } from '@/components/site/contact-form';
import { PageHead } from '@/components/site/page-parts';
import { contacts } from '@/lib/contacts';
import { pageContext, pageMeta, type LangProps } from '@/lib/page';
import { getSiteData } from '@/lib/site-data';

export async function generateMetadata({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  return pageMeta(lang, '/contact', d.nav.groups.company.items.contact[0], d.pages.contact.text);
}

export default async function Page({ params }: LangProps) {
  const { lang, d } = await pageContext(params);
  const t = d.pages.contact;
  const site = await getSiteData(lang);
  const c = contacts(site);
  return (
    <>
      <PageHead title={t.title} text={t.text} />
      <div className="wrap grid gap-14 py-16 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-20 lg:py-24">
        <div className="max-w-2xl"><ContactForm t={t} f={d.pages.form} subjects={[...site.menu.solutions.map((s) => s.title), d.pages.form.other]} /></div>
        {(c.direct.length > 0 || c.place) && (
          <aside className="self-start rounded-2xl bg-fog p-7">
            <h2 className="text-[22px] font-bold tracking-tight">{t.direct}</h2>
            <ul className="mt-4 space-y-1 text-[17px]">
              {c.direct.map((x) => <li key={x.href}><a href={x.href} className="inline-block break-all py-1 font-medium text-ember underline underline-offset-4">{x.label}</a></li>)}
              {c.place && <li className="pt-2 text-steel">{c.place}</li>}
            </ul>
          </aside>
        )}
      </div>
    </>
  );
}
