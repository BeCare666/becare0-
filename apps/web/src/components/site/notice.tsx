import { ButtonLink } from '@/components/ui/button';

export function Notice({ title, text, href, cta }: { title: string; text: string; href: string; cta: string }) {
  return (
    <section className="wrap py-24 lg:py-36">
      <h1 className="title-section max-w-3xl">{title}</h1>
      <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-steel">{text}</p>
      <ButtonLink href={href} variant="dark" className="mt-9">{cta}</ButtonLink>
    </section>
  );
}
