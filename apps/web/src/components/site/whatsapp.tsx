'use client';

import { MessageCircle } from 'lucide-react';
import { whatsappLink } from '@/lib/contacts';
import { useSite } from '@/lib/site-context';

export function WhatsAppButton() {
  const { d, site } = useSite();
  const href = whatsappLink(site.settings, d.whatsapp.message);
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener" aria-label={d.whatsapp.label} title={d.whatsapp.label}
      className="fixed bottom-24 right-4 z-30 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-night shadow-[0_8px_24px_-8px_rgb(21_34_43/.6)] hover:bg-[#3be07a] lg:bottom-6 lg:right-6">
      <MessageCircle size={26} strokeWidth={2} />
    </a>
  );
}
