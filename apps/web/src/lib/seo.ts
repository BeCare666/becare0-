/** Adresse publique du site, sans barre finale. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

/**
 * Indexable seulement sur le site de production : jamais sur une préversion Vercel, ni en local, ni sans https.
 * VERCEL_ENV vaut « production » uniquement pour le déploiement du domaine principal.
 */
export const indexable = () => SITE_URL.startsWith('https://') && (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production');

/** Pages privées ou techniques, jamais indexées (FR et EN). */
export const PRIVATE_PATHS = ['/admin', '/devis/', '/recu/', '/diagnostic-approfondi/suivi/', '/desinscription/', '/espace', '/c/'];
