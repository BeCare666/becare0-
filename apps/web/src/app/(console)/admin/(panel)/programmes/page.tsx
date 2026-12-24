'use client';

import { ContentManager } from '@/components/admin/content-manager';
import { PageTitle } from '@/components/admin/ui';
import { PROGRAMS } from '@/lib/admin-contents';

export default function ProgramsPage() {
  return <><PageTitle title={PROGRAMS.title} text={PROGRAMS.text} /><ContentManager config={PROGRAMS} /></>;
}
