'use client';

import { useMemo, useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { en } from '@/i18n/en';
import { fr } from '@/i18n/fr';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { field, Panel, small, useAction } from './ui';

type Locale = 'fr' | 'en';
export interface SavedText { key: string; locale: Locale; value: string }

/** Pages du site → parties du dictionnaire. Les textes d'accessibilité restent fixes. */
const PAGES: [string, [string, string][]][] = [
  ['Accueil', [['hero', 'En-tête'], ['flow', 'Exemples animés'], ['invoice', 'Facture électronique'], ['build', 'Ce que nous construisons'], ['trades', 'Solutions par métier'], ['commitments', 'Engagements'], ['training', 'Formation IA'], ['platform', 'Plateforme en images'], ['problems', 'Vous vous reconnaissez'], ['automation', 'Automatisation par service'], ['offers', 'Solutions'], ['before', 'Comparaison à la main et automatisé'], ['method', 'Méthode'], ['diagnostic', 'Appel au diagnostic'], ['faq', 'Questions'], ['pages.testimonials', 'Titre des témoignages'], ['final', 'Dernier appel, en bas de chaque page']]],
  ['Menu, boutons et pied de page', [['nav', 'Menu'], ['cta', 'Boutons'], ['whatsapp', 'Bouton WhatsApp'], ['footer', 'Pied de page']]],
  ['Solutions et secteurs', [['pages.solutions', 'Page Solutions'], ['pages.otherSolutions', 'Autres solutions'], ['pages.sectors', 'Page Secteurs'], ['pages.otherSectors', 'Autres secteurs'], ['pages.aside', 'Encadré de contact'], ['pages.price', 'Prix et durée']]],
  ['Tarifs', [['pages.pricing', 'Page Tarifs (montants en chiffres, sans espace : FCFA puis euros)']]],
  ['Offres et métiers', [['pages.stories.plateformes', 'Plateformes web et mobiles'], ['pages.stories.application', 'Application mobile'], ['pages.stories.automatisation', 'Automatisation (complément)'], ['pages.stories.formation', 'Formation IA (complément)'], ['pages.stories.commerce', 'Commerce'], ['pages.stories.ecoles', 'Écoles'], ['pages.stories.cabinets', 'Cabinets'], ['pages.story', 'Titres communs']]],
  ['Facture électronique et pays', [['pages.stories.facture', 'Facture électronique, tous pays'], ['pages.stories.factureGabon', 'Facture électronique au Gabon'], ['pages.stories.factureBenin', 'Facture normalisée au Bénin'], ['pages.stories.gabon', 'Page Gabon'], ['pages.stories.benin', 'Page Bénin']]],
  ['Formations et campagnes', [['pages.trainings', 'Page Formations'], ['pages.landing', 'Boutons des pages de campagne']]],
  ['Programmes BeCare', [['pages.programs', 'Pages des programmes']]],
  ['Méthode', [['pages.method', 'Page Méthode']]],
  ['À propos', [['pages.about', 'Page À propos']]],
  ['Réalisations, ressources, questions', [['pages.work', 'Page Réalisations'], ['pages.resources', 'Page Ressources'], ['pages.faq', 'Page Questions fréquentes']]],
  ['Contact et formulaires', [['pages.contact', 'Page Contact'], ['pages.topics', 'Sujets des demandes gratuites'], ['pages.form', 'Champs et messages des formulaires']]],
  ['Diagnostic', [['pages.diagnostic', 'Page Diagnostic']]],
  ['Rendez-vous', [['pages.booking', 'Page Rendez-vous']]],
  ['Devis, paiements et reçus', [['pages.quote', 'Page du devis et paiement'], ['pages.deep', 'Diagnostic approfondi'], ['pages.receipt', 'Reçu'], ['pages.unsubscribe', 'Désinscription (prospection)']]],
  ['Espace client', [['pages.space', 'Connexion et suivi de projet']]],
  ['Pages légales', [['pages.legal', 'Mentions légales'], ['pages.privacy', 'Confidentialité']]],
  ['Google et messages', [['meta', 'Titre et description pour Google'], ['notFound', 'Page introuvable'], ['pages.unavailable', 'Contenu indisponible']]],
];

const at = (dict: object, path: string) => path.split('.').reduce<unknown>((n, k) => (n as Record<string, unknown> | undefined)?.[k], dict);
/** Tous les textes sous un chemin : « hero » → hero.title, hero.text. */
function leaves(node: unknown, path: string): string[] {
  return typeof node === 'string' ? [path] : Object.entries((node ?? {}) as object).flatMap(([k, v]) => leaves(v, `${path}.${k}`));
}
const plain = (s: string) => s.replace(/\u00a0/g, ' ').replace(/\u2060/g, '');
const original = (key: string, l: Locale) => plain(String(at(l === 'fr' ? fr : en, key)));

export function TextEditor({ saved, reload }: { saved: SavedText[]; reload: () => Promise<void> }) {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [page, setPage] = useState(0);
  const [q, setQ] = useState('');
  const [draft, setDraft] = useState<Record<string, string>>({});
  const stored = useMemo(() => new Map(saved.map((s) => [`${s.locale}:${s.key}`, s.value])), [saved]);
  const value = (key: string, l: Locale) => draft[`${l}:${key}`] ?? stored.get(`${l}:${key}`) ?? original(key, l);

  const search = q.trim().toLowerCase();
  const sections = (search ? PAGES.flatMap(([, s]) => s) : PAGES[page][1])
    .map(([path, name]) => ({ path, name, keys: leaves(at(fr, path), path).filter((k) => !search || `${value(k, 'fr')} ${value(k, 'en')}`.toLowerCase().includes(search)) }))
    .filter((s) => s.keys.length);
  const changed = Object.entries(draft).filter(([k, v]) => { const [l, key] = k.split(/:(.*)/) as [Locale, string]; return v !== (stored.get(k) ?? original(key, l)); });

  const save = () => run(async () => {
    const items = changed.map(([k, v]) => { const [locale, key] = k.split(/:(.*)/) as [Locale, string]; return { key, locale, value: v === original(key, locale) ? '' : v }; });
    await call('/admin/site/texts', { method: 'PUT', body: { items } });
    await reload();
    setDraft({});
  }, 'Textes enregistrés. Visibles sur le site en une minute environ.');

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-3">
        <select aria-label="Page à modifier" value={page} onChange={(e) => { setPage(Number(e.target.value)); setQ(''); }} className={cn(field, 'sm:w-80')}>{PAGES.map(([name], i) => <option key={name} value={i}>{name}</option>)}</select>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Chercher un texte du site" placeholder="Chercher un texte du site…" className={cn(field, 'sm:w-80')} />
      </div>
      <div className="space-y-6 pb-24">
        {sections.map((s) => (
          <Panel key={s.path} title={s.name}>
            <ul className="divide-y divide-line">{s.keys.map((key) => (
              <li key={key} className="grid gap-4 px-5 py-4 lg:grid-cols-2">{(['fr', 'en'] as const).map((l) => {
                const v = value(key, l);
                const base = original(key, l);
                return (
                  <div key={l}>
                    <label className="block text-[14px] text-steel">{l === 'fr' ? 'Français' : 'Anglais'}
                      <textarea lang={l} rows={Math.min(14, Math.max(1, v.split('\n').length, Math.ceil(v.length / 52)))} maxLength={20000} value={v} onChange={(e) => setDraft({ ...draft, [`${l}:${key}`]: e.target.value })} className={cn(field, 'mt-1 block py-2.5 leading-relaxed text-night', v !== base && 'border-ember')} />
                    </label>
                    {v !== base && <button type="button" onClick={() => setDraft({ ...draft, [`${l}:${key}`]: base })} className="min-h-10 text-[14px] font-semibold text-ember">Revenir au texte d’origine</button>}
                    {base.includes('{') && <p className="mt-1 text-[14px] text-steel">Gardez {base.match(/\{\w+\}/g)?.join(' et ')} : le site les remplace par le bon nombre.</p>}
                  </div>
                );
              })}</li>
            ))}</ul>
          </Panel>
        ))}
        {!sections.length && <p className="text-[15.5px] text-steel">Aucun texte ne correspond. Les solutions, formations et articles se modifient dans leur propre module.</p>}
      </div>
      {changed.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white lg:left-64"><div className="mx-auto flex max-w-[88rem] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <p className="text-[15px] font-medium">{changed.length} texte{changed.length > 1 ? 's' : ''} à enregistrer</p>
          <div className="flex gap-2.5"><button type="button" onClick={() => setDraft({})} className={buttonClass('outline', small)}>Abandonner</button><button type="button" disabled={busy} onClick={() => void save()} className={buttonClass('primary', small)}>Enregistrer</button></div>
        </div></div>
      )}
    </>
  );
}
