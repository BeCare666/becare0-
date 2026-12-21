'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { buttonClass, ButtonLink } from '@/components/ui/button';
import type { Dict } from '@/i18n';
import { cn } from '@/lib/cn';
import type { DiagnosticQuestion, DiagnosticResult } from '@/lib/content';
import { useSite } from '@/lib/site-context';
import { track } from '@/lib/track';
import { ConsentAndError, PersonFields, SelectField, useFocusRef, useSubmit, type FormText } from './form-parts';

const DRAFT = 'becare:diagnostic';

/** Une question à la fois, puis les coordonnées, puis le résultat calculé par l'API. */
export function Diagnostic({ questions, sectors, t, f, deep }: { questions: DiagnosticQuestion[]; sectors: string[]; t: Dict['pages']['diagnostic']; f: FormText; deep?: Dict['pages']['deep'] }) {
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const focus = useFocusRef();
  const { busy, error, setError, submit } = useSubmit<DiagnosticResult>('/diagnostic', f, (r) => {
    try { sessionStorage.removeItem(DRAFT); } catch { /* navigation privée */ }
    setResult(r);
    track('diagnostic_done');
  });

  // Réponses gardées dans cet onglet seulement, si la page est rechargée. Les coordonnées, elles, ne sont jamais gardées.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(DRAFT) || 'null') as Record<string, number> | null;
      const known = questions.filter((q) => Number.isInteger(saved?.[q.id]));
      if (!saved || !known.length) return;
      setAnswers(Object.fromEntries(known.map((q) => [q.id, saved[q.id]])));
      const missing = questions.findIndex((q) => !known.includes(q));
      setStep(missing < 0 ? questions.length : missing);
      setStarted(true);
    } catch { /* brouillon illisible : on repart de zéro */ }
  }, [questions]);

  // Chaque écran repart du haut : le précédent pouvait être plus long.
  useEffect(() => { if (started) document.getElementById('diagnostic')?.scrollIntoView({ block: 'start' }); }, [step, started, result]);

  function choose(id: string, value: number) {
    const next = { ...answers, [id]: value };
    setAnswers(next);
    try { sessionStorage.setItem(DRAFT, JSON.stringify(next)); } catch { /* navigation privée */ }
    setStep(step + 1);
  }
  const restart = () => { setAnswers({}); setStep(0); setResult(null); setStarted(false); };

  if (result) return <Result r={result} t={t} deep={deep} restart={restart} />;

  if (!started) {
    return (
      <div className="max-w-2xl">
        <ul className="border-b border-line">
          {t.how.map(([title, text]) => (
            <li key={title} className="border-t border-line py-6">
              <p className="font-display text-[22px] font-bold tracking-tight">{title}</p>
              <p className="mt-1.5 text-[17px] leading-relaxed text-steel">{text}</p>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => { setStarted(true); track('diagnostic_start'); }} className={buttonClass('primary', 'mt-9')}>{t.start} <ArrowRight size={17} /></button>
      </div>
    );
  }

  const total = questions.length;
  const q = questions[step];
  return (
    <div className="max-w-2xl">
      <p className="text-[15px] font-medium text-steel">{q ? t.progress.replace('{n}', String(step + 1)).replace('{total}', String(total)) : t.last}</p>
      <div aria-hidden className="mt-3 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full origin-left bg-flame transition-transform duration-300" style={{ transform: `scaleX(${step / total})` }} /></div>

      {q ? (
        <div key={q.id} role="group" aria-labelledby="question">
          <h2 id="question" ref={focus} tabIndex={-1} className="mt-9 text-[28px] font-bold leading-tight tracking-[-0.03em] outline-none lg:text-[36px]">{q.question}</h2>
          <ul className="mt-8 space-y-3">
            {q.options.map((o, i) => {
              const on = answers[q.id] === i;
              return (
                <li key={o}>
                  <button type="button" aria-pressed={on} onClick={() => choose(q.id, i)}
                    className={cn('flex min-h-15 w-full items-center gap-4 rounded-xl border px-5 py-3.5 text-left text-[17px] transition-colors', on ? 'border-night bg-fog font-semibold' : 'border-line bg-white hover:border-night')}>
                    <span aria-hidden className={cn('h-5 w-5 shrink-0 rounded-full border-2', on ? 'border-[6px] border-night' : 'border-steel')} />{o}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <form method="post" className="mt-9 space-y-6" onSubmit={(e) => { e.preventDefault(); void submit(e.currentTarget, { answers }); }}>
          <div>
            <h2 ref={focus} tabIndex={-1} className="text-[28px] font-bold leading-tight tracking-[-0.03em] outline-none lg:text-[36px]">{t.contactTitle}</h2>
            <p className="mt-3 text-[17px] leading-relaxed text-steel">{t.contactText}</p>
          </div>
          <PersonFields t={f} />
          <SelectField t={f} name="sector" label={t.sector} choose={t.chooseSector} options={sectors} />
          <ConsentAndError t={f} error={error} />
          <button disabled={busy} className={buttonClass('primary', 'w-full sm:w-auto')}>{busy ? f.sending : t.submit}</button>
        </form>
      )}
      {step > 0 && <button type="button" onClick={() => { setError(''); setStep(step - 1); }} className="mt-8 inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-steel hover:text-night"><ArrowLeft size={16} /> {t.previous}</button>}
    </div>
  );
}

function Result({ r, t, deep, restart }: { r: DiagnosticResult; t: Dict['pages']['diagnostic']; deep?: Dict['pages']['deep']; restart: () => void }) {
  const { href, d, site } = useSite();
  const focus = useFocusRef();
  return (
    <div>
      <div className="grid gap-10 rounded-3xl bg-night p-7 text-mist sm:p-10 lg:grid-cols-2 lg:gap-16 lg:p-14">
        <div>
          <p className="text-[16px] text-haze">{t.score}</p>
          <p className="mt-1 font-display text-[84px] font-bold leading-none tracking-[-0.05em] text-flame-2 lg:text-[112px]">{r.score}<span className="text-[26px] tracking-normal text-haze"> / 100</span></p>
          <h2 ref={focus} tabIndex={-1} className="mt-6 text-[28px] font-bold leading-tight tracking-[-0.03em] outline-none lg:text-[34px]">{r.title}</h2>
          <p className="mt-3 text-[17px] leading-relaxed text-haze">{r.text}</p>
        </div>
        <dl className="space-y-7 self-center">
          {r.axes.map((a) => (
            <div key={a.key}>
              <div className="flex items-baseline justify-between gap-4 text-[17px]"><dt className="font-semibold">{a.label}</dt><dd className="tabular-nums text-haze">{a.score} / 100</dd></div>
              <div aria-hidden className="mt-2.5 h-2 overflow-hidden rounded-full bg-night-line"><div className="h-full rounded-full bg-mist" style={{ width: `${a.score}%` }} /></div>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-16 grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-20">
        <div>
          <h2 className="title-section">{t.priorities}</h2>
          {r.priorities.length ? (
            <ol className="mt-9 border-b border-line">
              {r.priorities.map((p, i) => (
                <li key={p.id} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-5 border-t border-line py-7">
                  <span className={cn('grid h-10 w-10 place-items-center rounded-full font-display text-[17px] font-bold', i === 0 ? 'bg-flame' : 'bg-night text-mist')}>{i + 1}</span>
                  <div>
                    <h3 className="text-[24px] font-bold leading-snug tracking-[-0.025em]">{p.title}</h3>
                    <p className="mt-2 text-[17px] leading-relaxed text-steel">{p.text}</p>
                    <Link href={href(`/solutions/${p.slug}`)} className="mt-3 inline-flex min-h-8 items-center gap-2 text-[15px] font-semibold text-ember">{t.solution} <ArrowRight size={16} /></Link>
                  </div>
                </li>
              ))}
            </ol>
          ) : <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-steel">{t.none}</p>}
        </div>
        <aside className="self-start rounded-2xl bg-fog p-7">
          <p className="font-display text-[22px] font-bold tracking-tight">{t.nextTitle}</p>
          <p className="mt-2.5 text-[16px] leading-relaxed text-steel">{t.nextText}</p>
          <ButtonLink href={href('/rendez-vous')} className="mt-6 w-full">{d.cta.book}</ButtonLink>
          <button type="button" onClick={restart} className={buttonClass('outline', 'mt-3 w-full')}>{t.restart}</button>
          {site.has.deep && deep && (
            <div className="mt-7 border-t border-line pt-6">
              <p className="font-display text-[19px] font-bold tracking-tight">{deep.teaserTitle}</p>
              <p className="mt-1.5 text-[15.5px] leading-relaxed text-steel">{deep.teaserText}</p>
              <Link href={href('/diagnostic-approfondi')} className="mt-2 inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-ember">{deep.teaserCta} <ArrowRight size={16} /></Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
