'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';
import { useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { arrange, type Block } from '@/lib/layout';
import { Panel, small, useAction } from './ui';

/** Ordre et affichage d'une liste fixe : blocs de l'accueil, liens du menu. */
export function ArrangeList({ name, labels, saved, title }: { name: 'home' | 'company'; labels: Record<string, string>; saved?: Block[]; title: string }) {
  const { call } = useAuth();
  const { busy, run } = useAction();
  const [blocks, setBlocks] = useState(() => arrange(Object.keys(labels), saved));
  const move = (i: number, by: number) => { const n = [...blocks]; [n[i], n[i + by]] = [n[i + by], n[i]]; setBlocks(n); };
  const icon = 'grid h-11 w-11 place-items-center rounded-lg text-steel hover:bg-fog hover:text-night disabled:opacity-30';
  return (
    <Panel title={title} aside={<button type="button" disabled={busy} onClick={() => void run(() => call(`/admin/site/layouts/${name}`, { method: 'PUT', body: { blocks } }), 'Enregistré. Visible sur le site en une minute environ.')} className={buttonClass('primary', small)}>Enregistrer</button>}>
      <ul className="divide-y divide-line">
        {blocks.map((b, i) => (
          <li key={b.key} className="flex items-center gap-2 py-2 pl-5 pr-3">
            <label className="flex min-h-11 flex-1 items-center gap-3 text-[15.5px] font-medium"><input type="checkbox" checked={b.on} onChange={(e) => setBlocks(blocks.map((x) => (x.key === b.key ? { ...x, on: e.target.checked } : x)))} className="h-5 w-5 accent-night" /><span className={cn(!b.on && 'text-steel line-through')}>{labels[b.key]}</span></label>
            <button type="button" aria-label={`Monter ${labels[b.key]}`} disabled={i === 0} onClick={() => move(i, -1)} className={icon}><ArrowUp size={17} /></button>
            <button type="button" aria-label={`Descendre ${labels[b.key]}`} disabled={i === blocks.length - 1} onClick={() => move(i, 1)} className={icon}><ArrowDown size={17} /></button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
