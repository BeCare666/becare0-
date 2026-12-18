'use client';

import { ImagePlus, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { small, useAction } from './ui';

const MAX_MB = 10;

/** Choix d'une image. Le fichier part directement vers Cloudinary avec une signature donnée par l'API. */
export function ImageField({ label, value, set }: { label: string; value: string; set: (url: string) => void }) {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const id = useId();
  const [local, setLocal] = useState('');

  const send = (file: File | undefined) => {
    if (!file) return;
    setLocal(file.name);
    void run(async () => {
      if (file.size > MAX_MB * 1024 * 1024) throw new Error(`Image trop lourde : ${MAX_MB} Mo au maximum`);
      const { url, fields } = await call<{ url: string; fields: Record<string, string> }>('/admin/site/upload-signature', { body: {} });
      const body = new FormData();
      for (const [k, v] of Object.entries(fields)) body.set(k, v);
      body.set('file', file);
      const res = await fetch(url, { method: 'POST', body }).catch(() => null);
      const data = (await res?.json().catch(() => null)) as { secure_url?: string } | null;
      if (!res?.ok || !data?.secure_url) throw new Error('L’image n’a pas pu être envoyée. Vérifiez son format (JPG, PNG, WebP ou AVIF) et réessayez.');
      set(data.secure_url);
    }, 'Image envoyée').finally(() => setLocal(''));
  };
  return (
    <div>
      <p className="text-[15px] font-medium">{label} <span className="font-normal text-steel">(facultatif)</span></p>
      <div className="mt-1.5 flex flex-wrap items-center gap-4 rounded-lg border border-steel/50 p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value && <img src={value} alt="" className="h-20 w-32 rounded-md bg-fog object-cover" />}
        <label htmlFor={id} className={buttonClass('outline', `${small} cursor-pointer focus-within:outline-3 focus-within:outline-flame`)}><ImagePlus size={17} /> {busy ? `Envoi de ${local}…` : value ? 'Remplacer' : 'Choisir une image'}
          <input id={id} type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} onChange={(e) => { send(e.target.files?.[0]); e.target.value = ''; }} className="sr-only" />
        </label>
        {value && <button type="button" onClick={() => set('')} className="inline-flex min-h-11 items-center gap-2 px-2 text-[14.5px] font-semibold text-steel hover:text-ember"><Trash2 size={16} /> Retirer</button>}
      </div>
    </div>
  );
}
