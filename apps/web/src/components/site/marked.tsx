import { Fragment } from 'react';

/** Emplacements à remplir avant la mise en ligne : [À COMPLÉTER : …], [À CONFIRMER : …], [SOURCE À AJOUTER] et leur version anglaise. */
export const MARK = /(\[(?:À COMPLÉTER|À CONFIRMER|SOURCE À AJOUTER|TO COMPLETE|TO CONFIRM|SOURCE TO ADD)[^\]]*\])/;

/**
 * Texte montré aux visiteurs : un emplacement à remplir n'apparaît jamais.
 * Après une phrase terminée, seul l'emplacement est retiré ; sinon la phrase n'a pas de sens sans lui et tout le texte est vide.
 */
export function publicText(text: string): string {
  const parts = text.split(MARK);
  if (parts.length === 1) return text;
  const kept = parts[0].trim();
  return /[.!?]$/.test(kept) ? kept : '';
}

/** Texte dont les emplacements à remplir sont surlignés. */
export function Marked({ children }: { children: string }) {
  return children.split(MARK).map((part, i) => (MARK.test(part)
    ? <mark key={i} className="rounded border border-dashed border-ember bg-flame/15 px-1.5 py-0.5 font-sans text-[.82em] font-medium tracking-normal text-night [overflow-wrap:anywhere]">{part}</mark>
    : <Fragment key={i}>{part}</Fragment>));
}
