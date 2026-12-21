import { fileURLToPath } from 'node:url';

const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Racine du dépôt : évite que Next en devine une autre plus haut sur le disque.
  outputFileTracingRoot: fileURLToPath(new URL('../..', import.meta.url)),
  // Titre et description toujours dans le <head> dès le premier envoi : leur envoi différé provoque des erreurs d'hydratation (React 418).
  htmlLimitedBots: /.*/,
  images: { remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com' }] },
  async redirects() {
    // Anciennes adresses. Temporaires (307) : elles restent réversibles.
    const moved = {
      '/solutions/presence-en-ligne': '/solutions/plateformes', '/secteurs/commerce': '/solutions/commerce', '/secteurs/services': '/solutions/cabinets', '/secteurs/education': '/solutions/ecoles',
      '/ressources/articles': '/ressources', '/ressources/:slug((?!articles$)[^/]+)': '/ressources/articles/:slug',
    };
    return Object.entries(moved).flatMap(([source, destination]) => ['', '/en'].map((l) => ({ source: l + source, destination: l + destination, permanent: false })));
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Le lien de réinitialisation contient un jeton : il ne doit fuiter dans aucun en-tête Referer.
      { source: '/admin/:path*', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }, { key: 'X-Robots-Tag', value: 'noindex' }] },
      // Devis, commandes, reçus, désinscription et espace client : le lien privé contient un jeton.
      ...['/devis/:t', '/en/devis/:t', '/recu/:t', '/en/recu/:t', '/diagnostic-approfondi/suivi/:t', '/en/diagnostic-approfondi/suivi/:t', '/desinscription/:t', '/en/desinscription/:t', '/espace/:t*', '/en/espace/:t*'].map((source) => ({ source, headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }, { key: 'X-Robots-Tag', value: 'noindex' }] })),
    ];
  },
};
export default nextConfig;
