import { API_URL } from './api';

export type Conversion = 'whatsapp' | 'diagnostic_start' | 'diagnostic_done' | 'booking' | 'audit';

/** Compteur anonyme par jour (Admin › Statistiques). Aucun cookie, aucun identifiant. Un échec ne gêne jamais le visiteur. */
export function track(event: Conversion) {
  fetch(`${API_URL}/conversions`, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ event }) }).catch(() => undefined);
}
