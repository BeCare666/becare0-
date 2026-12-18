'use client';

import { Notice } from '@/components/site/notice';
import { useSite } from '@/lib/site-context';

export default function NotFound() {
  const { d, href } = useSite();
  return <Notice title={d.notFound.title} text={d.notFound.text} href={href('/')} cta={d.notFound.back} />;
}
