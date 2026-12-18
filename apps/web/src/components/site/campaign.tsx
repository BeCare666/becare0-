'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { barePath } from '@/i18n/config';

/**
 * Arrivée par une publicité (?utm_source=…) ou par une page de campagne (/c/…) : l'origine est gardée dans l'onglet,
 * puis jointe au formulaire envoyé. Aucun cookie, aucun traceur.
 */
export function Campaign() {
  const path = barePath(usePathname() || '/');
  useEffect(() => {
    const found = Object.fromEntries([...new URLSearchParams(window.location.search)].filter(([k]) => k.startsWith('utm_')));
    if (path.startsWith('/c/')) found.utm_campaign ??= path.slice(3);
    if (!Object.keys(found).length) return;
    try { sessionStorage.setItem('becare:campaign', JSON.stringify(found)); } catch { /* navigation privée */ }
  }, [path]);
  return null;
}
