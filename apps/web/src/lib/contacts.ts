import type { SiteData } from './site-data';

/** Coordonnées publiques par défaut. Une valeur saisie dans Admin › Réseaux et contacts passe avant. */
export const CONTACT_DEFAULTS: Record<string, string> = {
  'contact.whatsapp': '+229 01 91 74 68 14', 'contact.phone': '+229 01 91 74 68 14', 'contact.email': 'contact@becare.online', 'contact.email2': 'info@becare.online',
};

const SOCIALS = { facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', youtube: 'YouTube', tiktok: 'TikTok', x: 'X' };

/** Lien WhatsApp avec un premier message déjà écrit. Sans numéro dans l'admin : null. */
export function whatsappLink(settings: Record<string, string>, message: string) {
  const n = settings['contact.whatsapp']?.replace(/\D/g, '');
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(message)}` : null;
}

/** N'expose que ce qui a été renseigné dans l'admin. */
export function contacts({ settings: s }: SiteData) {
  const wa = s['contact.whatsapp']?.replace(/\D/g, '');
  return {
    direct: [
      wa && { label: 'WhatsApp', href: `https://wa.me/${wa}` },
      s['contact.phone'] && { label: s['contact.phone'], href: `tel:${s['contact.phone'].replace(/[^\d+]/g, '')}` },
      s['contact.email'] && { label: s['contact.email'], href: `mailto:${s['contact.email']}` },
      s['contact.email2'] && { label: s['contact.email2'], href: `mailto:${s['contact.email2']}` },
    ].filter((c): c is { label: string; href: string } => !!c),
    place: s['contact.place'],
    socials: Object.entries(SOCIALS).map(([k, label]) => ({ label, href: s[`social.${k}`] ?? '' })).filter((x) => x.href.startsWith('https://')),
  };
}
