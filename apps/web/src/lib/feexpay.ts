'use client';

import { api } from './api';

export interface Checkout { paymentId: string; amount: number; description: string; customer: { name: string; email: string; phone: string | null }; dev?: boolean }

declare global {
  interface Window { FeexPayButton?: { init: (containerId: string, options: Record<string, unknown>) => void } }
}

const FEEX_TOKEN = process.env.NEXT_PUBLIC_FEEXPAY_PUBLIC_KEY;
const FEEX_SHOP = process.env.NEXT_PUBLIC_FEEXPAY_SHOP_ID;
const FEEX_SDK = 'https://api-v2.feexpay.me/feexpay-javascript-sdk/index.js';

function loadFeexPay(): Promise<void> {
  if (window.FeexPayButton) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = FEEX_SDK;
    s.async = true;
    s.onload = () => (window.FeexPayButton ? resolve() : reject(new Error('sdk')));
    s.onerror = () => reject(new Error('sdk'));
    document.body.appendChild(s);
  });
}

/**
 * Paiement FeexPay (module officiel v2, même méthode qu'IFA), puis vérification par le serveur.
 * Le paiement n'est JAMAIS validé par le navigateur : il transmet seulement la référence reçue.
 * Hors production et sans clé : le serveur répond `dev` et le paiement est simulé.
 * `token` : lien privé du devis ou de la commande. Résout quand il faut recharger la page.
 */
export async function payOnline(checkoutPath: string, token: string): Promise<void> {
  const c = await api<Checkout>(checkoutPath, { body: {} });
  if (c.dev) {
    await api(`/payments/${c.paymentId}/dev-confirm`, { body: { token } });
    return;
  }
  if (!FEEX_TOKEN || !FEEX_SHOP) throw new Error('unavailable');
  await loadFeexPay();
  await new Promise<void>((resolve) => {
    const box = document.createElement('div');
    box.id = 'feexpay-render';
    box.className = 'feexpay-overlay';
    document.body.appendChild(box);
    window.FeexPayButton!.init('feexpay-render', {
      token: FEEX_TOKEN, id: FEEX_SHOP, amount: c.amount, custom_id: c.paymentId, description: c.description, mode: 'LIVE', currency: 'XOF',
      callback: async (response: { transaction_id?: string; reference?: string }) => {
        box.remove();
        const reference = response?.transaction_id || response?.reference;
        // Une vérification refusée ou en attente se voit au rechargement : le statut vient du serveur.
        if (reference) await api(`/payments/${c.paymentId}/feexpay`, { body: { token, reference } }).catch(() => undefined);
        resolve();
      },
    });
  });
}
