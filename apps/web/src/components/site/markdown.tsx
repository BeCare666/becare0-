import Link from 'next/link';
import { Fragment } from 'react';
import { lp, type Lang } from '@/i18n/config';
import { Marked } from './marked';

/** **gras** et [liens](/chemin). Tout le reste est du texte : aucun HTML n'est interprété. */
function inline(text: string, lang: Lang) {
  return text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i} className="font-semibold text-night">{part.slice(2, -2)}</strong>;
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    const cls = 'font-medium text-ember underline underline-offset-4 hover:text-night';
    if (link && /^\/(?!\/)/.test(link[2])) return <Link key={i} href={lp(lang, link[2])} className={cls}>{link[1]}</Link>;
    if (link && link[2].startsWith('https://')) return <a key={i} href={link[2]} rel="noopener" className={cls}>{link[1]}</a>;
    return <Fragment key={i}>{link ? link[1] : <Marked>{part}</Marked>}</Fragment>;
  });
}

export function Blocks({ text, lang }: { text: string; lang: Lang }) {
  return text.trim().split(/\n\s*\n/).filter(Boolean).map((block, i) => {
    const lines = block.split('\n').map((l) => l.trim());
    if (lines.every((l) => l.startsWith('- '))) {
      return (
        <ul key={i} className="space-y-3">
          {lines.map((l) => <li key={l} className="relative pl-6 before:absolute before:left-0 before:top-[.62em] before:h-2 before:w-2 before:rounded-full before:bg-flame">{inline(l.slice(2), lang)}</li>)}
        </ul>
      );
    }
    return <p key={i}>{inline(lines.join(' '), lang)}</p>;
  });
}

/** « ## » ouvre une section. `split` : titre à gauche, contenu à droite sur grand écran. */
export function Markdown({ text, lang, split = false }: { text: string; lang: Lang; split?: boolean }) {
  const [intro, ...sections] = `\n${text.replace(/\r/g, '')}`.split(/\n## /);
  const prose = 'space-y-4 text-[17px] leading-[1.75] text-steel';
  return (
    <div className={split ? 'divide-y divide-line border-y border-line' : 'space-y-11'}>
      {intro.trim() && <div className={`${prose} ${split ? 'py-9' : ''}`}><Blocks text={intro} lang={lang} /></div>}
      {sections.map((s) => {
        const [title, ...rest] = s.split('\n');
        return (
          <section key={title} className={split ? 'grid gap-x-10 gap-y-4 py-9 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]' : ''}>
            <h2 className="text-[25px] font-bold leading-tight tracking-[-0.025em]">{title}</h2>
            <div className={`${prose} ${split ? '' : 'mt-4'}`}><Blocks text={rest.join('\n')} lang={lang} /></div>
          </section>
        );
      })}
    </div>
  );
}
