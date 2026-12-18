'use client';

import { createContext, useContext, useMemo } from 'react';
import type { ClientDict } from '@/i18n';
import { lp, type Lang } from '@/i18n/config';
import type { SiteData } from './site-data';

interface Value { lang: Lang; d: ClientDict; site: SiteData; href: (path: string) => string }
const Ctx = createContext<Value | null>(null);

export function SiteProvider({ lang, d, site, children }: Omit<Value, 'href'> & { children: React.ReactNode }) {
  const value = useMemo(() => ({ lang, d, site, href: (p: string) => lp(lang, p) }), [lang, d, site]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useSite() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSite hors SiteProvider');
  return v;
}
