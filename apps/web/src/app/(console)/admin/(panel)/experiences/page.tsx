'use client';

import { useState } from 'react';
import { ContentManager } from '@/components/admin/content-manager';
import { PageTitle, Tabs } from '@/components/admin/ui';
import { EXPERIENCES } from '@/lib/admin-contents';

type Tab = keyof typeof EXPERIENCES;

export default function ExperiencesPage() {
  const [tab, setTab] = useState<Tab>('figures');
  return (
    <>
      <PageTitle title="Expériences" text="Ce que BeCare a déjà fait. Une rubrique sans contenu publié n’apparaît pas sur le site."><Tabs label="Rubrique" value={tab} set={setTab} options={(Object.keys(EXPERIENCES) as Tab[]).map((k) => [k, EXPERIENCES[k].title])} /></PageTitle>
      <ContentManager key={tab} config={EXPERIENCES[tab]} />
    </>
  );
}
