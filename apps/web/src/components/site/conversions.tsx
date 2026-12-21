'use client';

import { useEffect } from 'react';
import { track } from '@/lib/track';

/** Compte les clics vers WhatsApp, où que soit le lien dans le site. */
export function Conversions() {
  useEffect(() => {
    const click = (e: MouseEvent) => { if ((e.target as Element | null)?.closest?.('a[href^="https://wa.me/"]')) track('whatsapp'); };
    document.addEventListener('click', click);
    return () => document.removeEventListener('click', click);
  }, []);
  return null;
}
