'use client';

import { notFound, useParams } from 'next/navigation';
import { ContentManager, type ContentConfig } from '@/components/admin/content-manager';
import { PageTitle } from '@/components/admin/ui';
import { CONTENTS } from '@/lib/admin-contents';

export default function ContentPage() {
  const { type } = useParams<{ type: string }>();
  const config = (CONTENTS as Record<string, ContentConfig>)[type];
  if (!config) notFound();
  return <><PageTitle title={config.title} text={config.text} /><ContentManager key={type} config={config} /></>;
}
