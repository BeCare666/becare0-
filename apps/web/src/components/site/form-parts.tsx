'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import type { Dict } from '@/i18n';
import { api, type ApiError } from '@/lib/api';
import { useSite } from '@/lib/site-context';

/** Origine publicitaire notée à l'arrivée par <Campaign>, dans cet onglet seulement. */
function campaign(): object {
  try { const c = sessionStorage.getItem('becare:campaign'); return c ? { campaign: JSON.parse(c) } : {}; } catch { return {}; }
}

export type FormText = Dict['pages']['form'];
export const inputClass = 'mt-2 w-full rounded-xl border border-steel/60 bg-white px-4 text-[16px]';

/** Envoi commun aux trois formulaires publics : ajoute la langue, traduit les erreurs. `conflict` : message d'un refus 409. */
export function useSubmit<T>(path: string, t: FormText, onDone: (data: T) => void, conflict?: { text: string; run: () => void }) {
  const { lang } = useSite();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(form: HTMLFormElement, extra: object = {}) {
    const v = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setBusy(true);
    setError('');
    try {
      onDone(await api<T>(path, { body: { ...v, ...extra, ...campaign(), consent: v.consent === 'on', locale: lang } }));
    } catch (err) {
      const s = (err as ApiError).status;
      if (s === 409 && conflict) conflict.run();
      setError(s === 409 && conflict ? conflict.text : s === 0 ? t.errors.network : s === 429 ? t.errors.many : s === 400 ? t.errors.invalid : t.errors.other);
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, submit };
}

/** Place le focus sur un titre dès qu'il apparaît : les lecteurs d'écran annoncent le nouvel écran. */
export const useFocusRef = () => useCallback((el: HTMLElement | null) => { el?.focus(); }, []);

/** Lien « ?sujet=facture » ou « ?sujet=audit » : le sujet est déjà choisi à l'ouverture du formulaire. */
export type Topics = Dict['pages']['topics'];
export function useTopic(topics: Topics) {
  const [topic, setTopic] = useState('');
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get('sujet');
    if (s === 'facture') setTopic(topics.invoice);
    if (s === 'audit') setTopic(topics.audit);
  }, [topics]);
  return topic;
}
/** Une demande d'audit ou de diagnostic facture se compte à part. */
export const isAudit = (form: HTMLFormElement, field: string, topics: Topics) => Object.values(topics).includes(String(new FormData(form).get(field)));

export function TextField({ name, label, t, type = 'text', auto, required, max }: { name: string; label: string; t: FormText; type?: string; auto: string; required?: boolean; max: number }) {
  return (
    <div>
      <label htmlFor={name} className="text-[15px] font-semibold">{label} {!required && <span className="font-normal text-steel">({t.optional})</span>}</label>
      <input id={name} name={name} type={type} autoComplete={auto} required={required} minLength={required ? 2 : undefined} maxLength={max} className={`${inputClass} h-12`} />
    </div>
  );
}

/** Nom, email, entreprise, téléphone. */
export function PersonFields({ t }: { t: FormText }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <TextField t={t} name="name" label={t.name} auto="name" required max={120} />
      <TextField t={t} name="email" label={t.email} type="email" auto="email" required max={190} />
      <TextField t={t} name="company" label={t.company} auto="organization" max={160} />
      <TextField t={t} name="phone" label={t.phone} type="tel" auto="tel" max={40} />
    </div>
  );
}

export function SelectField({ name, label, t, choose, options, required, initial = '' }: { name: string; label: string; t: FormText; choose: string; options: string[]; required?: boolean; initial?: string }) {
  return (
    <div>
      <label htmlFor={name} className="text-[15px] font-semibold">{label} {!required && <span className="font-normal text-steel">({t.optional})</span>}</label>
      <select key={initial} id={name} name={name} required={required} defaultValue={initial} className={`${inputClass} h-12`}>
        <option value="" disabled={required}>{choose}</option>
        {options.map((s) => <option key={s}>{s}</option>)}
      </select>
    </div>
  );
}

export function MessageField({ label, hint, t, required, max }: { label: string; hint: string; t: FormText; required?: boolean; max: number }) {
  return (
    <div>
      <label htmlFor="message" className="text-[15px] font-semibold">{label} {!required && <span className="font-normal text-steel">({t.optional})</span>}</label>
      <textarea id="message" name="message" required={required} minLength={10} maxLength={max} rows={6} aria-describedby="message-hint" className={`${inputClass} py-3 leading-relaxed`} />
      <p id="message-hint" className="mt-1.5 text-[14.5px] text-steel">{hint}</p>
    </div>
  );
}

/** Piège à robots, consentement et message d'erreur : la fin de chaque formulaire. */
export function ConsentAndError({ t, error }: { t: FormText; error: string }) {
  const { href } = useSite();
  return (
    <>
      <div aria-hidden className="absolute -left-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="flex items-start gap-3 text-[16px] leading-snug">
        <input id="consent" name="consent" type="checkbox" required className="mt-0.5 h-5 w-5 shrink-0 accent-night" />
        <div><label htmlFor="consent">{t.consent}</label> <Link href={href('/confidentialite')} className="text-ember underline underline-offset-4">{t.privacy}</Link></div>
      </div>
      <p role="alert" className={error ? 'rounded-xl bg-flame/15 px-4 py-3 text-[16px] font-medium' : 'sr-only'}>{error}</p>
    </>
  );
}
