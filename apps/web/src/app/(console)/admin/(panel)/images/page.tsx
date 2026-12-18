'use client';

import { ImageField } from '@/components/admin/image-field';
import { field, PageTitle, Panel, small, State, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';
import { useState } from 'react';

interface SiteImage { key: string; url: string; altFr: string | null; altEn: string | null }
const PLACES: [string, string, string][] = [
  ['share', 'Image de partage', 'S’affiche quand un lien du site est envoyé sur WhatsApp ou Facebook. Format conseillé : 1200 × 630.'],
  ['about', 'Page À propos', 'Grande photo en haut de la page : votre équipe ou votre lieu de travail.'],
  ['menu.solutions', 'Menu Solutions', 'Fond de l’encadré sombre du menu, sur ordinateur.'],
  ['menu.sectors', 'Menu Secteurs', 'Fond de l’encadré sombre du menu, sur ordinateur.'],
  ['menu.company', 'Menu BeCare', 'Fond de l’encadré sombre du menu, sur ordinateur.'],
];

function Place({ id, title, help, image, reload }: { id: string; title: string; help: string; image?: SiteImage; reload: () => Promise<void> }) {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [v, setV] = useState({ url: image?.url ?? '', altFr: image?.altFr ?? '', altEn: image?.altEn ?? '' });
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => { await call(`/admin/site/images/${id}`, v.url ? { method: 'PUT', body: v } : { method: 'DELETE' }); await reload(); }, 'Enregistré. Visible sur le site en une minute environ.');
  };
  return (
    <Panel title={title}>
      <form onSubmit={save} className="space-y-4 p-5">
        <p className="text-[15px] leading-relaxed text-steel">{help}</p>
        <ImageField label="Image" value={v.url} set={(url) => setV({ ...v, url })} />
        {v.url && id === 'about' && <div className="grid gap-3 sm:grid-cols-2">{(['altFr', 'altEn'] as const).map((k) => <label key={k} className="block text-[15px] font-medium">Description {k === 'altFr' ? 'en français' : 'en anglais'}<input maxLength={200} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={cn(field, 'mt-1.5 font-normal')} /></label>)}</div>}
        <button type="submit" disabled={busy || (!v.url && !image)} className={buttonClass('dark', small)}>Enregistrer</button>
      </form>
    </Panel>
  );
}

export default function ImagesPage() {
  const { data, error, loading, reload } = useApi<SiteImage[]>('/admin/site/images');
  return (
    <>
      <PageTitle title="Images du site" text="Les images des formations, réalisations et articles se choisissent dans leur propre module." />
      {data ? <div className="grid items-start gap-6 xl:grid-cols-2">{PLACES.map(([id, title, help]) => <Place key={id} id={id} title={title} help={help} image={data.find((i) => i.key === id)} reload={reload} />)}</div> : <Panel><State error={error} loading={loading} retry={reload} /></Panel>}
    </>
  );
}
