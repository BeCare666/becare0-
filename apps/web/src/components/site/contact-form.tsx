'use client';

import { useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import type { Dict } from '@/i18n';
import { ConsentAndError, MessageField, PersonFields, SelectField, useFocusRef, useSubmit, type FormText } from './form-parts';

/** Un seul sujet possible : il est envoyé sans être demandé. */
export function ContactForm({ t, f, subjects }: { t: Dict['pages']['contact']; f: FormText; subjects: string[] }) {
  const [sent, setSent] = useState(false);
  const { busy, error, submit } = useSubmit('/contact', f, () => setSent(true));
  const focus = useFocusRef();

  if (sent) {
    return (
      <div className="rounded-2xl bg-fog p-8">
        <h2 ref={focus} tabIndex={-1} className="text-[28px] font-bold tracking-tight outline-none">{t.sentTitle}</h2>
        <p className="mt-3 text-[17px] leading-relaxed text-steel">{t.sentText}</p>
        <button type="button" onClick={() => setSent(false)} className={buttonClass('outline', 'mt-7')}>{t.again}</button>
      </div>
    );
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); void submit(e.currentTarget); }} method="post" className="space-y-6">
      <PersonFields t={f} />
      {subjects.length > 1 ? <SelectField t={f} name="subject" label={f.subject} choose={f.choose} options={subjects} required /> : <input type="hidden" name="subject" value={subjects[0]} />}
      <MessageField t={f} label={t.message} hint={t.hint} required max={5000} />
      <ConsentAndError t={f} error={error} />
      <button disabled={busy} className={buttonClass('primary', 'w-full sm:w-auto')}>{busy ? f.sending : t.send}</button>
    </form>
  );
}
