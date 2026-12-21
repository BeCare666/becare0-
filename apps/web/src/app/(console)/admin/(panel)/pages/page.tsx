'use client';

import { useState } from 'react';
import { ArrangeList } from '@/components/admin/arrange-list';
import { TextEditor, type SavedText } from '@/components/admin/text-editor';
import { PageTitle, Panel, State, Tabs } from '@/components/admin/ui';
import type { Block } from '@/lib/layout';
import { useApi } from '@/lib/use-api';

const HOME = { invoice: 'Facture électronique', build: 'Ce que nous construisons', trades: 'Solutions par métier', commitments: 'Engagements', training: 'Formation IA', figures: 'Chiffres clés', platform: 'Plateforme en images', problems: 'Vous vous reconnaissez', automation: 'Automatisation par service', offers: 'Solutions', before: 'Comparaison à la main et automatisé', method: 'Méthode', cases: 'Réalisations', testimonials: 'Témoignages', diagnostic: 'Appel au diagnostic', faq: 'Questions fréquentes' };
const COMPANY = { about: 'À propos', method: 'Notre méthode', trainings: 'Formations', faq: 'Questions fréquentes', contact: 'Contact' };

export default function PagesPage() {
  const [tab, setTab] = useState<'texts' | 'layout'>('texts');
  const texts = useApi<SavedText[]>('/admin/site/texts');
  const settings = useApi<Record<string, unknown>>('/admin/site/settings');
  return (
    <>
      <PageTitle title="Pages et menu" text="Tous les textes fixes du site, dans les deux langues."><Tabs label="Rubrique" value={tab} set={setTab} options={[['texts', 'Textes'], ['layout', 'Ordre et affichage']]} /></PageTitle>
      {tab === 'texts' ? (texts.data ? <TextEditor saved={texts.data} reload={texts.reload} /> : <Panel><State error={texts.error} loading={texts.loading} retry={texts.reload} /></Panel>)
        : settings.data ? (
          <div className="grid items-start gap-6 xl:grid-cols-2">
            <ArrangeList name="home" title="Blocs de l’accueil" labels={HOME} saved={settings.data['layout.home'] as Block[] | undefined} />
            <div><ArrangeList name="company" title="Menu BeCare" labels={COMPANY} saved={settings.data['layout.company'] as Block[] | undefined} />
              <p className="mt-4 text-[15px] leading-relaxed text-steel">Les chiffres clés sont masqués par défaut : activez-les seulement avec de vrais chiffres. Ce réglage vaut aussi pour la page À propos. Une rubrique sans contenu publié reste cachée, même si elle est cochée.</p></div>
          </div>
        ) : <Panel><State error={settings.error} loading={settings.loading} retry={settings.reload} /></Panel>}
    </>
  );
}
