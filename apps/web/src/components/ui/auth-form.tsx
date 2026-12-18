'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Logo } from '@/components/brand/logo';
import { buttonClass } from './button';

export interface Field { name: string; label: string; type: 'email' | 'password'; autoComplete: string; minLength?: number; hint?: string }

/** Cadre et formulaire communs aux trois écrans d'accès. `onSubmit` lève une erreur dont le message est affiché. */
export function AuthForm({ title, text, fields, submit, onSubmit, link }: {
  title: string; text?: string; fields: Field[]; submit: string; onSubmit: (v: Record<string, string>) => Promise<void>; link: { href: string; label: string };
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError('');
    try { await onSubmit(values); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  return (
    <AuthFrame title={title} text={text}>
      <form onSubmit={send} method="post" className="mt-8 space-y-5">
        {fields.map((f) => (
          <div key={f.name}>
            <label htmlFor={f.name} className="block text-[15px] font-semibold">{f.label}</label>
            <input id={f.name} name={f.name} type={f.type} autoComplete={f.autoComplete} minLength={f.minLength} required aria-describedby={f.hint ? `${f.name}-hint` : undefined}
              className="mt-2 h-12 w-full rounded-xl border border-steel/60 bg-white px-4 text-[16px]" />
            {f.hint && <p id={`${f.name}-hint`} className="mt-1.5 text-[14px] text-steel">{f.hint}</p>}
          </div>
        ))}
        <p role="alert" className={error ? 'rounded-xl bg-flame/15 px-4 py-3 text-[15px] font-medium text-night' : 'sr-only'}>{error}</p>
        <button disabled={busy} className={buttonClass('dark', 'w-full')}>{busy ? 'Un instant…' : submit}</button>
      </form>
      <Link href={link.href} className="mt-6 inline-block py-2 text-[15px] font-medium underline underline-offset-4">{link.label}</Link>
    </AuthFrame>
  );
}

export function AuthFrame({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-12">
      <Logo />
      <h1 className="mt-10 text-[34px] font-bold leading-tight tracking-[-0.03em]">{title}</h1>
      {text && <p className="mt-3 text-[16px] leading-relaxed text-steel">{text}</p>}
      {children}
    </main>
  );
}
