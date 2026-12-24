'use client';

import { useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import type { Dict } from '@/i18n';
import { ConsentAndError, MessageField, PersonFields, useFocusRef, useSubmit, type FormText } from './form-parts';

export function ProgramForm({ slug, t, f }: { slug: string; t: Dict['pages']['programs']; f: FormText }) {
  const [sent, setSent] = useState(false);
  const { busy, error, submit } = useSubmit(`/programs/${encodeURIComponent(slug)}/apply`, f, () => setSent(true), { text: t.conflict, run: () => {} });
  const focus = useFocusRef();
  if (sent) {
    return (
      <div className="rounded-2xl bg-fog p-8">
        <h2 ref={focus} tabIndex={-1} className="text-[28px] font-bold tracking-tight outline-none">{t.sentTitle}</h2>
        <p className="mt-3 text-[17px] leading-relaxed text-steel">{t.sentText}</p>
      </div>
    );
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); void submit(e.currentTarget, { terms: true }); }} method="post" className="space-y-6">
      <PersonFields t={f} />
      <MessageField t={f} label={t.message} hint={t.hint} required max={5000} />
      <label className="flex items-start gap-3 text-[16px] leading-snug"><input type="checkbox" required className="mt-0.5 h-5 w-5 shrink-0 accent-night" /><span>{t.terms}</span></label>
      <ConsentAndError t={f} error={error} />
      <button disabled={busy} className={buttonClass('primary', 'w-full sm:w-auto')}>{busy ? f.sending : t.send}</button>
    </form>
  );
}
