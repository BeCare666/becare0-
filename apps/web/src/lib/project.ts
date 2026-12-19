import { useEffect, useRef } from 'react';

/** Suivi de projet, commun à l'espace client et à l'administration. */
export type StepStatus = 'TODO' | 'DOING' | 'REVIEW' | 'DONE';
export interface Step { id: string; title: string; text: string | null; dueAt: string | null; status: StepStatus; approvedAt: string | null }
export interface FileRef { id: string; name: string; mime: string; size: number }
export interface Entry { id: string; kind: 'MESSAGE' | 'STEP'; fromClient: boolean; authorName: string; body: string; createdAt: string; files: FileRef[] }

/** « Maquettes|REVIEW>DONE » : étape et nouvel état, écrits par le serveur dans le fil. */
export function stepChange(body: string) {
  const cut = body.lastIndexOf('|');
  return { title: body.slice(0, cut), to: body.slice(cut + 1).split('>')[1] as StepStatus };
}

/** Mêmes limites que l'API. */
export const FILE_TYPES = '.jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx';
export const MAX_FILES = 5;
export const MAX_BYTES = 10 * 1024 * 1024;

export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const EVERY = 5000;
/** Page qui se met à jour seule : demande le numéro de version toutes les 5 secondes, seulement quand l'onglet est visible. */
export function useLive(version: number | undefined, ask: () => Promise<{ version: number }>, reload: () => Promise<unknown>) {
  const now = useRef({ version, ask, reload });
  now.current = { version, ask, reload };
  useEffect(() => {
    let busy = false;
    const check = async () => {
      const c = now.current;
      if (busy || document.hidden || c.version === undefined) return;
      busy = true;
      // Une coupure de réseau ne dérange pas la lecture : la vérification suivante rattrape.
      try { if ((await c.ask()).version !== now.current.version) await now.current.reload(); } catch { /* prochain essai */ } finally { busy = false; }
    };
    const timer = setInterval(() => void check(), EVERY);
    const back = () => void check();
    document.addEventListener('visibilitychange', back);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', back); };
  }, []);
}
