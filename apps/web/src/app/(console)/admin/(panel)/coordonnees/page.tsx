'use client';

import { useState } from 'react';
import { field, PageTitle, Panel, State, useAction } from '@/components/admin/ui';
import { buttonClass } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { useApi } from '@/lib/use-api';

type Values = Record<string, string>;
const GROUPS: [string, [string, string, string?][]][] = [
  ['Contact', [['contact.whatsapp', 'WhatsApp', '+229 …'], ['contact.phone', 'Téléphone', '+229 …'], ['contact.email', 'Email'], ['contact.place', 'Ville ou adresse']]],
  ['Réseaux sociaux', [['social.facebook', 'Facebook', 'https://'], ['social.instagram', 'Instagram', 'https://'], ['social.tiktok', 'TikTok', 'https://'], ['social.linkedin', 'LinkedIn', 'https://'], ['social.youtube', 'YouTube', 'https://'], ['social.x', 'X', 'https://']]],
  ['Mentions légales', [['legal.name', 'Nom de l’entreprise'], ['legal.form', 'Forme juridique'], ['legal.rccm', 'RCCM'], ['legal.ifu', 'IFU'], ['legal.address', 'Adresse'], ['legal.director', 'Responsable de la publication']]],
];

function Form({ saved }: { saved: Record<string, unknown> }) {
  const { call, user } = useAuth();
  const { busy, run } = useAction();
  const [v, setV] = useState<Values>(() => Object.fromEntries(GROUPS.flatMap(([, f]) => f.map(([k]) => [k, typeof saved[k] === 'string' ? (saved[k] as string) : '']))));
  const admin = user?.role === 'ADMIN';
  return (
    <form onSubmit={(e) => { e.preventDefault(); void run(() => call('/admin/site/settings', { method: 'PUT', body: { values: v } }), 'Enregistré. Visible sur le site en une minute environ.'); }}>
      <fieldset disabled={!admin} className="grid items-start gap-6 xl:grid-cols-3">
        {GROUPS.map(([title, fields]) => <Panel key={title} title={title}><div className="space-y-4 p-5">{fields.map(([k, label, hint]) => <label key={k} className="block text-[15px] font-medium">{label}<input maxLength={300} value={v[k]} placeholder={hint} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={cn(field, 'mt-1.5 font-normal')} /></label>)}</div></Panel>)}
      </fieldset>
      {admin ? <button type="submit" disabled={busy} className={buttonClass('primary', 'mt-6')}>Enregistrer les coordonnées</button> : <p className="mt-6 text-[15px] text-steel">Seul un administrateur peut modifier ces informations.</p>}
    </form>
  );
}

export default function ContactDetailsPage() {
  const { data, error, loading, reload } = useApi<Record<string, unknown>>('/admin/site/settings');
  return (
    <>
      <PageTitle title="Coordonnées" text="Un champ vide n’apparaît pas sur le site. Le bouton WhatsApp s’affiche dès que le numéro est rempli." />
      {data ? <Form saved={data} /> : <Panel><State error={error} loading={loading} retry={reload} /></Panel>}
    </>
  );
}
